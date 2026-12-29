import { describe, expect, it, vi } from 'vitest'

vi.mock('electron', () => ({
  app: { getVersion: () => '0.1.1' },
  net: { fetch: vi.fn() },
  shell: { openPath: vi.fn() }
}))

vi.mock('electron-log', () => ({
  default: { error: vi.fn(), warn: vi.fn(), info: vi.fn() }
}))

import {
  compareSemver,
  parseSha256Sums,
  pickWindowsInstallerAsset,
  UPDATE_REPO
} from '../../../src/main/updater'

describe('main/updater helpers', () => {
  it('points to topance/md-studio public repository', () => {
    expect(UPDATE_REPO).toBe('topance/md-studio')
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

  it('prefers Windows x64 setup installer asset', () => {
    const picked = pickWindowsInstallerAsset([
      { name: 'SHA256SUMS.txt', browser_download_url: 'https://example/sums', size: 128 },
      { name: 'portable.exe', browser_download_url: 'https://example/p.exe', size: 100 },
      { name: 'marktext-win-x64-0.1.2-setup.exe', browser_download_url: 'https://example/setup.exe', size: 150 }
    ])
    expect(picked?.name).toBe('marktext-win-x64-0.1.2-setup.exe')
    expect(pickWindowsInstallerAsset([])).toBeNull()
  })
})
