import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { app, net, shell, type BrowserWindow } from 'electron'
import log from 'electron-log'
import type { UpdateProgressInfo } from '../../shared/types/ipc'

export const UPDATE_REPO = 'topance/md-studio'
const LATEST_RELEASE_API = `https://api.github.com/repos/${UPDATE_REPO}/releases/latest`
const REQUEST_TIMEOUT_MS = 12_000
const DOWNLOAD_TIMEOUT_MS = 10 * 60 * 1000
const PROGRESS_THROTTLE_MS = 150

export interface ReleaseAsset {
  name: string
  browser_download_url: string
  size: number
}

interface GithubReleaseResponse {
  tag_name?: string
  name?: string
  html_url?: string
  assets?: ReleaseAsset[]
}

interface PendingUpdate {
  version: string
  installerAsset: ReleaseAsset
  sha256Asset: ReleaseAsset | null
  releaseUrl: string
}

interface ParsedSemver {
  major: number
  minor: number
  patch: number
  prerelease: string[]
}

const parseSemver = (raw: string): ParsedSemver | null => {
  const cleaned = raw.trim().replace(/^v/i, '').split('+')[0] ?? ''
  const [core, pre] = cleaned.split('-', 2)
  if (!core) return null
  const parts = core.split('.').map((part) => Number.parseInt(part, 10))
  if (parts.length < 3 || parts.some((n) => !Number.isFinite(n) || n < 0)) {
    return null
  }
  return {
    major: parts[0]!,
    minor: parts[1]!,
    patch: parts[2]!,
    prerelease: pre ? pre.split('.') : []
  }
}

/**
 * Compare two SemVer strings (with optional leading `v`).
 * Returns 1 if `a > b`, -1 if `a < b`, 0 if equal.
 */
export const compareSemver = (a: string, b: string): number => {
  const pa = parseSemver(a)
  const pb = parseSemver(b)
  if (!pa || !pb) return 0

  if (pa.major !== pb.major) return pa.major > pb.major ? 1 : -1
  if (pa.minor !== pb.minor) return pa.minor > pb.minor ? 1 : -1
  if (pa.patch !== pb.patch) return pa.patch > pb.patch ? 1 : -1

  // Stable release has higher precedence than pre-release of same core version.
  if (pa.prerelease.length === 0 && pb.prerelease.length > 0) return 1
  if (pa.prerelease.length > 0 && pb.prerelease.length === 0) return -1

  const len = Math.max(pa.prerelease.length, pb.prerelease.length)
  for (let i = 0; i < len; i++) {
    const ia = pa.prerelease[i]
    const ib = pb.prerelease[i]
    if (ia === undefined) return -1
    if (ib === undefined) return 1
    if (ia === ib) continue
    const na = /^\d+$/.test(ia) ? Number(ia) : null
    const nb = /^\d+$/.test(ib) ? Number(ib) : null
    if (na !== null && nb !== null) return na > nb ? 1 : -1
    if (na !== null) return -1
    if (nb !== null) return 1
    return ia > ib ? 1 : -1
  }

  return 0
}

/**
 * Parse GNU `sha256sum` formatted text (`<hash>  <filename>`) into a filename -> lowercase hash map.
 */
export const parseSha256Sums = (content: string): Map<string, string> => {
  const map = new Map<string, string>()
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line) continue
    const match = /^([a-fA-F0-9]{64})\s+\*?(.+)$/.exec(line)
    if (match) {
      map.set(match[2]!.trim(), match[1]!.toLowerCase())
    }
  }
  return map
}

export const pickWindowsInstallerAsset = (assets: ReleaseAsset[]): ReleaseAsset | null => {
  const exeAssets = assets.filter((a) => /\.exe$/i.test(a.name))
  if (exeAssets.length === 0) return null
  return (
    exeAssets.find((a) => /setup\.exe$/i.test(a.name) && /x64/i.test(a.name)) ??
    exeAssets.find((a) => /setup\.exe$/i.test(a.name)) ??
    exeAssets[0] ??
    null
  )
}

const formatMB = (bytes: number): string => {
  if (!Number.isFinite(bytes) || bytes <= 0) return ''
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const safeSend = (
  win: BrowserWindow | null,
  channel: 'mt::UPDATE_AVAILABLE' | 'mt::UPDATE_NOT_AVAILABLE' | 'mt::UPDATE_DOWNLOADED' | 'mt::UPDATE_ERROR',
  message: string
): void => {
  if (win && !win.isDestroyed() && !win.webContents.isDestroyed()) {
    win.webContents.send(channel, message)
  }
}

const safeSendProgress = (win: BrowserWindow | null, info: UpdateProgressInfo): void => {
  if (win && !win.isDestroyed() && !win.webContents.isDestroyed()) {
    win.webContents.send('mt::UPDATE_PROGRESS', info)
  }
}

const fetchWithTimeout = async(url: string, timeoutMs: number): Promise<Response> => {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await net.fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'md-studio-updater'
      }
    })
  } finally {
    clearTimeout(timer)
  }
}

let busy = false
let activeWin: BrowserWindow | null = null
let pendingUpdate: PendingUpdate | null = null

export const checkForUpdates = async(browserWindow: BrowserWindow | null): Promise<void> => {
  if (busy) {
    safeSend(browserWindow, 'mt::UPDATE_NOT_AVAILABLE', '正在检查或下载更新，请稍候…')
    return
  }

  busy = true
  activeWin = browserWindow
  pendingUpdate = null

  try {
    const res = await fetchWithTimeout(LATEST_RELEASE_API, REQUEST_TIMEOUT_MS)
    if (res.status === 404) {
      safeSend(activeWin, 'mt::UPDATE_NOT_AVAILABLE', `当前已是最新版本 (v${app.getVersion()})`)
      return
    }
    if (!res.ok) {
      throw new Error(`GitHub 接口返回异常状态码 (${res.status})`)
    }

    const release = (await res.json()) as GithubReleaseResponse
    const latestTag = (release.tag_name || '').trim()
    const currentVersion = app.getVersion()

    if (!latestTag || compareSemver(latestTag, currentVersion) <= 0) {
      safeSend(activeWin, 'mt::UPDATE_NOT_AVAILABLE', `当前已是最新版本 (v${currentVersion})`)
      return
    }

    const assets = Array.isArray(release.assets) ? release.assets : []
    const installerAsset = pickWindowsInstallerAsset(assets)
    const releaseUrl = release.html_url || `https://github.com/${UPDATE_REPO}/releases`

    if (!installerAsset) {
      safeSend(
        activeWin,
        'mt::UPDATE_NOT_AVAILABLE',
        `发现新版本 ${latestTag}，但尚未找到 Windows 安装包，请稍后重试。`
      )
      return
    }

    const sha256Asset = assets.find((a) => /^SHA256SUMS\.txt$/i.test(a.name)) ?? null
    pendingUpdate = {
      version: latestTag,
      installerAsset,
      sha256Asset,
      releaseUrl
    }

    const sizeText = formatMB(installerAsset.size)
    const detail = sizeText ? `（当前 v${currentVersion}，安装包约 ${sizeText}）` : `（当前 v${currentVersion}）`
    safeSend(
      activeWin,
      'mt::UPDATE_AVAILABLE',
      `发现新版本 ${latestTag}${detail}，是否立即下载并安装？`
    )
  } catch (err) {
    const msg = err instanceof Error && err.name === 'AbortError'
      ? '检查更新超时，请检查网络连接后重试。'
      : `检查更新失败：${err instanceof Error ? err.message : String(err)}`
    log.error('[updater] checkForUpdates failed:', err)
    safeSend(activeWin, 'mt::UPDATE_ERROR', msg)
  } finally {
    busy = false
  }
}

export const handleUpdateDecision = async(needUpdate: boolean): Promise<void> => {
  if (!needUpdate) {
    pendingUpdate = null
    return
  }
  const update = pendingUpdate
  if (!update || busy) {
    return
  }

  busy = true
  const destDir = path.join(os.tmpdir(), 'md-studio-updates')
  const safeFilename = path.basename(update.installerAsset.name)
  const destPath = path.join(destDir, safeFilename)

  try {
    await fs.promises.mkdir(destDir, { recursive: true })

    const initialTotal = Number.isFinite(update.installerAsset.size) && update.installerAsset.size > 0
      ? update.installerAsset.size
      : 0
    safeSendProgress(activeWin, {
      version: update.version,
      percent: initialTotal > 0 ? 0 : null,
      transferred: 0,
      total: initialTotal,
      phase: 'downloading'
    })

    const downloadRes = await fetchWithTimeout(
      update.installerAsset.browser_download_url,
      DOWNLOAD_TIMEOUT_MS
    )
    if (!downloadRes.ok || !downloadRes.body) {
      throw new Error(`下载安装包失败 (HTTP ${downloadRes.status})`)
    }

    const headerLength = Number.parseInt(downloadRes.headers.get('content-length') ?? '', 10)
    const totalBytes = Number.isFinite(headerLength) && headerLength > 0 ? headerLength : initialTotal
    let transferredBytes = 0
    let lastEmittedPercent = initialTotal > 0 ? 0 : -1
    let lastEmitTime = Date.now()

    const hash = crypto.createHash('sha256')
    const writeStream = fs.createWriteStream(destPath)
    const reader = downloadRes.body.getReader()

    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        if (value) {
          hash.update(value)
          transferredBytes += value.byteLength
          const now = Date.now()
          const nextPercent = totalBytes > 0
            ? Math.min(100, Math.round((transferredBytes / totalBytes) * 100))
            : null
          const percentChanged = nextPercent !== null && nextPercent !== lastEmittedPercent
          if (percentChanged || now - lastEmitTime >= PROGRESS_THROTTLE_MS) {
            lastEmitTime = now
            if (nextPercent !== null) {
              lastEmittedPercent = nextPercent
            }
            safeSendProgress(activeWin, {
              version: update.version,
              percent: nextPercent,
              transferred: transferredBytes,
              total: totalBytes,
              phase: 'downloading'
            })
          }
          if (!writeStream.write(value)) {
            await new Promise<void>((resolve, reject) => {
              writeStream.once('drain', resolve)
              writeStream.once('error', reject)
            })
          }
        }
      }
      await new Promise<void>((resolve, reject) => {
        writeStream.end(() => resolve())
        writeStream.once('error', reject)
      })
    } catch (streamErr) {
      writeStream.destroy()
      await fs.promises.rm(destPath, { force: true }).catch(() => {})
      throw streamErr
    }

    // Verify SHA-256 when SHA256SUMS.txt is published alongside the installer.
    if (update.sha256Asset) {
      safeSendProgress(activeWin, {
        version: update.version,
        percent: 100,
        transferred: transferredBytes,
        total: totalBytes || transferredBytes,
        phase: 'verifying'
      })
      const sumRes = await fetchWithTimeout(
        update.sha256Asset.browser_download_url,
        REQUEST_TIMEOUT_MS
      )
      if (sumRes.ok) {
        const expectedMap = parseSha256Sums(await sumRes.text())
        const expected = expectedMap.get(update.installerAsset.name)
        const actual = hash.digest('hex').toLowerCase()
        if (expected && expected !== actual) {
          await fs.promises.rm(destPath, { force: true }).catch(() => {})
          throw new Error('安装包 SHA-256 校验未通过，已取消安装，请重新尝试。')
        }
      }
    }

    pendingUpdate = null
    safeSendProgress(activeWin, {
      version: update.version,
      percent: 100,
      transferred: transferredBytes,
      total: totalBytes || transferredBytes,
      phase: 'launching'
    })
    safeSend(
      activeWin,
      'mt::UPDATE_DOWNLOADED',
      `新版本 ${update.version} 下载完成，正在启动安装向导（请先保存未保存的文档）…`
    )

    const openErr = await shell.openPath(destPath)
    if (openErr) {
      throw new Error(`无法启动安装程序：${openErr}`)
    }
  } catch (err) {
    const msg = err instanceof Error && err.name === 'AbortError'
      ? '下载更新超时，请稍后重试。'
      : `更新下载失败：${err instanceof Error ? err.message : String(err)}`
    log.error('[updater] download failed:', err)
    safeSend(activeWin, 'mt::UPDATE_ERROR', msg)
  } finally {
    busy = false
  }
}
