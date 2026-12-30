import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { app, BrowserWindow, net, shell } from 'electron'
import log from 'electron-log'
import type { UpdateAvailableInfo, UpdateProgressInfo } from '../../shared/types/ipc'

export const UPDATE_REPO = 'topance/md-studio'
const LATEST_RELEASE_API = `https://api.github.com/repos/${UPDATE_REPO}/releases/latest`
const REQUEST_TIMEOUT_MS = 12_000
const DOWNLOAD_STALL_TIMEOUT_MS = 45_000
const PROGRESS_THROTTLE_MS = 150

const ACCEPT_GITHUB_API = 'application/vnd.github+json'
const ACCEPT_BINARY = 'application/octet-stream'
const ACCEPT_TEXT = 'text/plain, */*'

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
  sessionId: number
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
  const [major, minor, patch] = parts
  if (
    major === undefined ||
    minor === undefined ||
    patch === undefined ||
    parts.some((n) => !Number.isFinite(n) || n < 0)
  ) {
    return null
  }
  return {
    major,
    minor,
    patch,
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
    if (match && match[1] && match[2]) {
      map.set(match[2].trim(), match[1].toLowerCase())
    }
  }
  return map
}

export const pickWindowsInstallerAsset = (
  assets: ReleaseAsset[],
  arch: string = process.arch
): ReleaseAsset | null => {
  const exeAssets = assets.filter((a) => /\.exe$/i.test(a.name))
  if (exeAssets.length === 0) return null
  const archPattern = arch === 'arm64' ? /arm64/i : /x64/i
  return (
    exeAssets.find((a) => /setup\.exe$/i.test(a.name) && archPattern.test(a.name)) ??
    exeAssets.find((a) => /setup\.exe$/i.test(a.name)) ??
    exeAssets[0] ??
    null
  )
}

const formatMB = (bytes: number): string => {
  if (!Number.isFinite(bytes) || bytes <= 0) return ''
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const getLiveWindows = (preferred: BrowserWindow | null): BrowserWindow[] => {
  const all = typeof BrowserWindow?.getAllWindows === 'function'
    ? BrowserWindow.getAllWindows().filter((w) => !w.isDestroyed() && !w.webContents.isDestroyed())
    : []
  if (all.length > 0) return all
  if (preferred && !preferred.isDestroyed() && !preferred.webContents.isDestroyed()) {
    return [preferred]
  }
  return []
}

const broadcast = (
  preferredWin: BrowserWindow | null,
  channel:
    | 'mt::UPDATE_AVAILABLE'
    | 'mt::UPDATE_NOT_AVAILABLE'
    | 'mt::UPDATE_DOWNLOADED'
    | 'mt::UPDATE_ERROR'
    | 'mt::UPDATE_PROGRESS',
  payload: string | UpdateAvailableInfo | UpdateProgressInfo
): void => {
  for (const win of getLiveWindows(preferredWin)) {
    win.webContents.send(channel, payload)
  }
}

const fetchWithTimeout = async(
  url: string,
  timeoutMs: number,
  accept: string
): Promise<Response> => {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await net.fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: accept,
        'User-Agent': 'md-studio-updater'
      }
    })
  } finally {
    clearTimeout(timer)
  }
}

const closeWriteStream = (stream: fs.WriteStream): Promise<void> =>
  new Promise((resolve) => {
    if (stream.closed || stream.destroyed) {
      resolve()
      return
    }
    stream.once('close', () => resolve())
    stream.destroy()
  })

const promoteInstallerFile = async(partPath: string, destDir: string, safeFilename: string): Promise<string> => {
  const ext = path.extname(safeFilename)
  const base = path.basename(safeFilename, ext)

  for (let attempt = 0; attempt < 10; attempt++) {
    const candidateName = attempt === 0 ? safeFilename : `${base}-${attempt + 1}${ext}`
    const candidatePath = path.join(destDir, candidateName)
    try {
      await fs.promises.rm(candidatePath, { force: true }).catch(() => {})
      await fs.promises.rename(partPath, candidatePath)
      return candidatePath
    } catch (err) {
      const code = (err as NodeJS.ErrnoException)?.code
      if (code === 'EBUSY' || code === 'EPERM' || code === 'EACCES') {
        log.warn(`[updater] target path locked (${code}), trying alternate filename:`, candidatePath)
        continue
      }
      throw err
    }
  }

  throw new Error('旧安装程序正在运行并占用目标文件，请先关闭旧安装向导后重试。')
}

let busy = false
let sessionSeq = 0
let activeWin: BrowserWindow | null = null
let pendingUpdate: PendingUpdate | null = null
let activeDownloadController: AbortController | null = null
let activeDownloadSessionId: number | null = null
let canceledByUser = false

export const checkForUpdates = async(browserWindow: BrowserWindow | null): Promise<void> => {
  if (busy) {
    broadcast(browserWindow, 'mt::UPDATE_NOT_AVAILABLE', '正在检查或下载更新，请稍候…')
    return
  }

  busy = true
  activeWin = browserWindow
  pendingUpdate = null
  const sessionId = ++sessionSeq

  broadcast(activeWin, 'mt::UPDATE_PROGRESS', {
    sessionId,
    version: '',
    percent: null,
    transferred: 0,
    total: 0,
    phase: 'checking'
  })

  try {
    const res = await fetchWithTimeout(LATEST_RELEASE_API, REQUEST_TIMEOUT_MS, ACCEPT_GITHUB_API)
    if (res.status === 404) {
      broadcast(activeWin, 'mt::UPDATE_NOT_AVAILABLE', `当前已是最新版本 (v${app.getVersion()})`)
      return
    }
    if (!res.ok) {
      throw new Error(`GitHub 接口返回异常状态码 (${res.status})`)
    }

    const release = (await res.json()) as GithubReleaseResponse
    const latestTag = (release.tag_name || '').trim()
    const currentVersion = app.getVersion()

    if (!latestTag || compareSemver(latestTag, currentVersion) <= 0) {
      broadcast(activeWin, 'mt::UPDATE_NOT_AVAILABLE', `当前已是最新版本 (v${currentVersion})`)
      return
    }

    const assets = Array.isArray(release.assets) ? release.assets : []
    const installerAsset = pickWindowsInstallerAsset(assets)
    const releaseUrl = release.html_url || `https://github.com/${UPDATE_REPO}/releases`

    if (!installerAsset) {
      broadcast(
        activeWin,
        'mt::UPDATE_NOT_AVAILABLE',
        `发现新版本 ${latestTag}，但尚未找到 Windows 安装包，请稍后重试。`
      )
      return
    }

    const sha256Asset = assets.find((a) => /^SHA256SUMS\.txt$/i.test(a.name)) ?? null
    pendingUpdate = {
      sessionId,
      version: latestTag,
      installerAsset,
      sha256Asset,
      releaseUrl
    }

    const sizeText = formatMB(installerAsset.size)
    const detail = sizeText ? `（当前 v${currentVersion}，安装包约 ${sizeText}）` : `（当前 v${currentVersion}）`
    broadcast(activeWin, 'mt::UPDATE_AVAILABLE', {
      sessionId,
      version: latestTag,
      message: `发现新版本 ${latestTag}${detail}，是否立即下载并安装？`
    })
  } catch (err) {
    const msg = err instanceof Error && err.name === 'AbortError'
      ? '检查更新超时，请检查网络连接后重试。'
      : `检查更新失败：${err instanceof Error ? err.message : String(err)}`
    log.error('[updater] checkForUpdates failed:', err)
    broadcast(activeWin, 'mt::UPDATE_ERROR', msg)
  } finally {
    busy = false
  }
}

export const cancelUpdateDownload = (sessionId?: number): void => {
  if (!activeDownloadController) return
  if (sessionId !== undefined && activeDownloadSessionId !== sessionId) return
  canceledByUser = true
  activeDownloadController.abort()
}

export const handleUpdateDecision = async(
  needUpdate: boolean,
  sessionId?: number
): Promise<void> => {
  if (sessionId !== undefined && pendingUpdate && pendingUpdate.sessionId !== sessionId) {
    // Ignore stale dismiss/confirm callbacks from superseded update prompts.
    return
  }
  if (!needUpdate) {
    pendingUpdate = null
    return
  }
  const update = pendingUpdate
  if (!update || busy) {
    return
  }

  busy = true
  canceledByUser = false
  const downloadController = new AbortController()
  activeDownloadController = downloadController
  activeDownloadSessionId = update.sessionId

  let stalled = false
  let stallTimer: ReturnType<typeof setTimeout> | null = null
  const resetStallTimer = (): void => {
    if (stallTimer) clearTimeout(stallTimer)
    stallTimer = setTimeout(() => {
      stalled = true
      downloadController.abort()
    }, DOWNLOAD_STALL_TIMEOUT_MS)
  }

  const destDir = path.join(os.tmpdir(), 'md-studio-updates')
  const safeFilename = path.basename(update.installerAsset.name)
  const partPath = path.join(destDir, `${safeFilename}.${crypto.randomUUID()}.part`)

  try {
    await fs.promises.mkdir(destDir, { recursive: true })

    const initialTotal = Number.isFinite(update.installerAsset.size) && update.installerAsset.size > 0
      ? update.installerAsset.size
      : 0
    broadcast(activeWin, 'mt::UPDATE_PROGRESS', {
      sessionId: update.sessionId,
      version: update.version,
      percent: initialTotal > 0 ? 0 : null,
      transferred: 0,
      total: initialTotal,
      phase: 'downloading'
    })

    resetStallTimer()
    const downloadRes = await net.fetch(update.installerAsset.browser_download_url, {
      signal: downloadController.signal,
      headers: {
        Accept: ACCEPT_BINARY,
        'User-Agent': 'md-studio-updater'
      }
    })
    if (!downloadRes.ok || !downloadRes.body) {
      throw new Error(`下载安装包失败 (HTTP ${downloadRes.status})`)
    }

    const headerLength = Number.parseInt(downloadRes.headers.get('content-length') ?? '', 10)
    const totalBytes = Number.isFinite(headerLength) && headerLength > 0 ? headerLength : initialTotal
    let transferredBytes = 0
    let lastEmittedPercent = initialTotal > 0 ? 0 : -1
    let lastEmitTime = Date.now()

    const hash = crypto.createHash('sha256')
    const writeStream = fs.createWriteStream(partPath)
    let streamError: Error | null = null
    // Attach an error handler immediately so async open/write errors never
    // become uncaught exceptions in the main process.
    writeStream.on('error', (err: Error) => {
      streamError = err
    })
    const reader = downloadRes.body.getReader()

    try {
      while (true) {
        resetStallTimer()
        const { done, value } = await reader.read()
        if (streamError) throw streamError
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
            broadcast(activeWin, 'mt::UPDATE_PROGRESS', {
              sessionId: update.sessionId,
              version: update.version,
              percent: nextPercent,
              transferred: transferredBytes,
              total: totalBytes,
              phase: 'downloading'
            })
          }
          if (!writeStream.write(value)) {
            await new Promise<void>((resolve, reject) => {
              if (streamError) {
                reject(streamError)
                return
              }
              const onDrain = (): void => {
                writeStream.off('error', onError)
                resolve()
              }
              const onError = (err: Error): void => {
                writeStream.off('drain', onDrain)
                reject(err)
              }
              writeStream.once('drain', onDrain)
              writeStream.once('error', onError)
            })
          }
        }
      }
      await new Promise<void>((resolve, reject) => {
        if (streamError) {
          reject(streamError)
          return
        }
        const onFinish = (): void => {
          writeStream.off('error', onError)
          resolve()
        }
        const onError = (err: Error): void => {
          writeStream.off('finish', onFinish)
          reject(err)
        }
        writeStream.once('finish', onFinish)
        writeStream.once('error', onError)
        writeStream.end()
      })
    } catch (err) {
      await reader.cancel().catch(() => {})
      await closeWriteStream(writeStream)
      await fs.promises.rm(partPath, { force: true }).catch(() => {})
      throw err
    } finally {
      if (stallTimer) {
        clearTimeout(stallTimer)
        stallTimer = null
      }
    }

    // Verify SHA-256 when SHA256SUMS.txt is published alongside the installer.
    if (update.sha256Asset) {
      broadcast(activeWin, 'mt::UPDATE_PROGRESS', {
        sessionId: update.sessionId,
        version: update.version,
        percent: 100,
        transferred: transferredBytes,
        total: totalBytes || transferredBytes,
        phase: 'verifying'
      })
      const sumRes = await fetchWithTimeout(
        update.sha256Asset.browser_download_url,
        REQUEST_TIMEOUT_MS,
        ACCEPT_TEXT
      )
      if (!sumRes.ok) {
        log.warn(`[updater] failed to fetch SHA256SUMS.txt (HTTP ${sumRes.status})`)
        await fs.promises.rm(partPath, { force: true }).catch(() => {})
        throw new Error(`无法获取安装包校验文件 (HTTP ${sumRes.status})，已取消安装，请稍后重试。`)
      }
      const expectedMap = parseSha256Sums(await sumRes.text())
      const expected = expectedMap.get(update.installerAsset.name)
      if (!expected) {
        log.warn(`[updater] checksum missing for asset ${update.installerAsset.name} in SHA256SUMS.txt`)
        await fs.promises.rm(partPath, { force: true }).catch(() => {})
        throw new Error('校验文件中缺少对应安装包的 SHA-256 记录，已取消安装。')
      }
      const actual = hash.digest('hex').toLowerCase()
      if (expected !== actual) {
        await fs.promises.rm(partPath, { force: true }).catch(() => {})
        throw new Error('安装包 SHA-256 校验未通过，已取消安装，请重新尝试。')
      }
    }

    const finalInstallerPath = await promoteInstallerFile(partPath, destDir, safeFilename)

    pendingUpdate = null
    broadcast(activeWin, 'mt::UPDATE_PROGRESS', {
      sessionId: update.sessionId,
      version: update.version,
      percent: 100,
      transferred: transferredBytes,
      total: totalBytes || transferredBytes,
      phase: 'launching'
    })
    broadcast(
      activeWin,
      'mt::UPDATE_DOWNLOADED',
      `新版本 ${update.version} 下载完成，正在启动安装向导（请先保存未保存的文档）…`
    )

    const openErr = await shell.openPath(finalInstallerPath)
    if (openErr) {
      throw new Error(`无法启动安装程序：${openErr}`)
    }
  } catch (err) {
    await fs.promises.rm(partPath, { force: true }).catch(() => {})
    if (canceledByUser) {
      broadcast(activeWin, 'mt::UPDATE_NOT_AVAILABLE', '已取消更新下载。')
      return
    }
    const msg = stalled || (err instanceof Error && err.name === 'AbortError')
      ? '下载更新超时（网络连接中断或无响应），请检查网络后重试。'
      : `更新下载失败：${err instanceof Error ? err.message : String(err)}`
    log.error('[updater] download failed:', err)
    broadcast(activeWin, 'mt::UPDATE_ERROR', msg)
  } finally {
    if (stallTimer) clearTimeout(stallTimer)
    activeDownloadController = null
    activeDownloadSessionId = null
    canceledByUser = false
    busy = false
  }
}
