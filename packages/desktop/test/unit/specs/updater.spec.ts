import { describe, expect, it, vi, beforeEach } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'

const { fetchMock, openPathMock } = vi.hoisted(() => ({
  fetchMock: vi.fn(),
  openPathMock: vi.fn()
}))

vi.mock('electron', () => ({
  app: { getVersion: () => '0.1.1' },
  BrowserWindow: { getAllWindows: () => [] },
  net: { fetch: fetchMock },
  shell: { openPath: openPathMock }
}))

vi.mock('electron-log', () => ({
  default: { error: vi.fn(), warn: vi.fn(), info: vi.fn() }
}))

import {
  cancelUpdateDownload,
  checkForUpdates,
  compareSemver,
  handleUpdateDecision,
  parseSha256Sums,
  pickWindowsInstallerAsset,
  UPDATE_REPO
} from '../../../src/main/updater'

describe('main/updater helpers', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    openPathMock.mockReset()
  })

  it('points to topance/md-studio public repository', () => {
    expect(UPDATE_REPO).toBe('topance/md-studio')
  })

  it('declares MD Studio as desktop package productName', () => {
    const pkgPath = path.resolve(__dirname, '../../../package.json')
    const pkg = JSON.parse(readFileSync(pkgPath, 'utf8')) as { name?: string; productName?: string }
    expect(pkg.name).toBe('marktext')
    expect(pkg.productName).toBe('MD Studio')
  })

  it('compares SemVer versions accurately', () => {
    expect(compareSemver('v0.1.2', '0.1.1')).toBe(1)
    expect(compareSemver('v0.1.1', '0.1.1')).toBe(0)
    expect(compareSemver('0.1.0', 'v0.1.1')).toBe(-1)
    expect(compareSemver('1.0.0', '0.9.9')).toBe(1)
    expect(compareSemver('0.2.0', '0.2.0-beta.1')).toBe(1)
    expect(compareSemver('0.2.0-beta.2', '0.2.0-beta.1')).toBe(1)
  })

  it('parses SHA256SUMS.txt entries', () => {
    const hash = 'A'.repeat(64)
    const parsed = parseSha256Sums(
      `${hash}  marktext-win-x64-0.1.2-setup.exe\n` +
      `${'b'.repeat(64)} *other.exe\n` +
      'invalid-line\n'
    )
    expect(parsed.get('marktext-win-x64-0.1.2-setup.exe')).toBe('a'.repeat(64))
    expect(parsed.get('other.exe')).toBe('b'.repeat(64))
    expect(parsed.size).toBe(2)
  })

  it('prefers matching architecture Windows setup installer asset', () => {
    const assets = [
      { name: 'SHA256SUMS.txt', browser_download_url: 'https://example/sums', size: 128 },
      { name: 'portable.exe', browser_download_url: 'https://example/p.exe', size: 100 },
      { name: 'md-studio-win-x64-0.1.3-setup.exe', browser_download_url: 'https://example/x64.exe', size: 150 },
      { name: 'md-studio-win-arm64-0.1.3-setup.exe', browser_download_url: 'https://example/arm64.exe', size: 150 }
    ]
    expect(pickWindowsInstallerAsset(assets, 'x64')?.name).toBe('md-studio-win-x64-0.1.3-setup.exe')
    expect(pickWindowsInstallerAsset(assets, 'arm64')?.name).toBe('md-studio-win-arm64-0.1.3-setup.exe')
    expect(pickWindowsInstallerAsset([])).toBeNull()
  })

  it('emits streaming download progress, sets proper Accept headers, and verifies SHA-256', async() => {
    const chunkA = new Uint8Array([1, 2, 3, 4])
    const chunkB = new Uint8Array([5, 6, 7, 8])
    const fullBytes = new Uint8Array([...chunkA, ...chunkB])
    const expectedHash = crypto.createHash('sha256').update(fullBytes).digest('hex')
    const assetName = 'md-studio-win-x64-0.1.3-setup.exe'

    const sendMock = vi.fn()
    const fakeWin = {
      isDestroyed: () => false,
      webContents: {
        isDestroyed: () => false,
        send: sendMock
      }
    } as unknown as Parameters<typeof checkForUpdates>[0]

    fetchMock
      .mockResolvedValueOnce({
        status: 200,
        ok: true,
        json: async() => ({
          tag_name: 'v0.1.3',
          html_url: 'https://github.com/topance/md-studio/releases/tag/v0.1.3',
          assets: [
            { name: assetName, browser_download_url: 'https://example/setup.exe', size: 8 },
            { name: 'SHA256SUMS.txt', browser_download_url: 'https://example/sums.txt', size: 96 }
          ]
        })
      })
      .mockResolvedValueOnce({
        status: 200,
        ok: true,
        headers: new Headers({ 'content-length': '8' }),
        body: new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(chunkA)
            controller.enqueue(chunkB)
            controller.close()
          }
        })
      })
      .mockResolvedValueOnce({
        status: 200,
        ok: true,
        text: async() => `${expectedHash}  ${assetName}\n`
      })
    openPathMock.mockResolvedValue('')

    await checkForUpdates(fakeWin)

    const availablePayload = sendMock.mock.calls.find(([ch]) => ch === 'mt::UPDATE_AVAILABLE')?.[1] as {
      sessionId: number
    }
    expect(availablePayload.sessionId).toBeGreaterThan(0)

    // A stale sessionId dismiss must not clear the current pending update.
    await handleUpdateDecision(false, availablePayload.sessionId - 1)
    await handleUpdateDecision(true, availablePayload.sessionId)

    expect(fetchMock.mock.calls[0]?.[1]?.headers?.Accept).toBe('application/vnd.github+json')
    expect(fetchMock.mock.calls[1]?.[1]?.headers?.Accept).toBe('application/octet-stream')
    expect(fetchMock.mock.calls[2]?.[1]?.headers?.Accept).toBe('text/plain, */*')

    const progressCalls = sendMock.mock.calls
      .filter(([channel]) => channel === 'mt::UPDATE_PROGRESS')
      .map(([, payload]) => payload)

    expect(progressCalls[0]).toMatchObject({ phase: 'checking' })
    expect(progressCalls.some((p) => p.phase === 'downloading' && p.percent === 50)).toBe(true)
    expect(progressCalls.some((p) => p.phase === 'downloading' && p.percent === 100)).toBe(true)
    expect(progressCalls.some((p) => p.phase === 'verifying')).toBe(true)
    expect(progressCalls[progressCalls.length - 1]).toMatchObject({ version: 'v0.1.3', percent: 100, phase: 'launching' })
    expect(sendMock.mock.calls.some(([channel]) => channel === 'mt::UPDATE_DOWNLOADED')).toBe(true)
    expect(openPathMock).toHaveBeenCalledTimes(1)
  })

  it('blocks installation when SHA256SUMS.txt fetch fails and supports cancel', async() => {
    const assetName = 'md-studio-win-x64-0.1.4-setup.exe'
    const sendMock = vi.fn()
    const fakeWin = {
      isDestroyed: () => false,
      webContents: {
        isDestroyed: () => false,
        send: sendMock
      }
    } as unknown as Parameters<typeof checkForUpdates>[0]

    fetchMock
      .mockResolvedValueOnce({
        status: 200,
        ok: true,
        json: async() => ({
          tag_name: 'v0.1.4',
          assets: [
            { name: assetName, browser_download_url: 'https://example/setup.exe', size: 4 },
            { name: 'SHA256SUMS.txt', browser_download_url: 'https://example/sums.txt', size: 64 }
          ]
        })
      })
      .mockResolvedValueOnce({
        status: 200,
        ok: true,
        headers: new Headers({ 'content-length': '4' }),
        body: new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(new Uint8Array([1, 2, 3, 4]))
            controller.close()
          }
        })
      })
      .mockResolvedValueOnce({
        status: 503,
        ok: false
      })

    await checkForUpdates(fakeWin)
    const available = sendMock.mock.calls.find(([ch]) => ch === 'mt::UPDATE_AVAILABLE')?.[1] as {
      sessionId: number
    }
    await handleUpdateDecision(true, available.sessionId)

    expect(openPathMock).not.toHaveBeenCalled()
    expect(sendMock.mock.calls.some(([ch]) => ch === 'mt::UPDATE_ERROR')).toBe(true)

    // Canceling when idle is a safe no-op.
    expect(() => cancelUpdateDownload()).not.toThrow()
  })
})
