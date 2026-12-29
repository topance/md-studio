import ced from 'ced'
import type { Encoding } from 'common/encoding'

const CED_ICONV_ENCODINGS: Record<string, string> = {
  'BIG5-CP950': 'big5',
  KSC: 'euckr',
  'ISO-2022-KR': 'euckr',
  GB: 'gb2312',
  ISO_2022_CN: 'gb2312',

  Unicode: 'utf8',

  // ISO-2022-JP is 7-bit, so decoding it as UTF-8 at least keeps the bytes
  // intact on save; iconv-lite has no ISO-2022-JP codec.
  JIS: 'utf8',

  // ced is only consulted once the buffer failed UTF-8 validation, so these
  // must never map back to utf8: decoding would replace the non-UTF-8 bytes
  // with U+FFFD and the next save would lose them. ced reports Latin-1 and
  // Windows-1252 text as ASCII; cp1252 is a superset of both.
  SJS: 'shiftjis',
  shiftjis: 'shiftjis',
  'ASCII-7-bit': 'cp1252',
  ASCII: 'cp1252',
  MACINTOSH: 'macintosh'
}

const BOM_ENCODINGS: Record<string, number[]> = {
  utf8: [0xef, 0xbb, 0xbf],
  utf16be: [0xfe, 0xff],
  utf16le: [0xff, 0xfe]
}

const checkSequence = (buffer: Buffer, sequence: number[]): boolean => {
  if (buffer.length < sequence.length) {
    return false
  }
  return sequence.every((v, i) => v === buffer[i])
}

const CED_SAMPLE_BYTES = 128 * 1024
const UTF8_PROBE_BYTES = 64 * 1024

// `ced` occasionally misdetects a valid UTF-8 file as a legacy double-byte
// encoding (notably GBK), mojibaking multi-byte text — e.g. Greek µ/κ/α become
// CJK 碌/魏/伪 (#3151). A NUL byte signals binary / BOM-less UTF-16, not a UTF-8
// text file.
const tryDecodeUtf8 = (buffer: Buffer): string | null => {
  if (buffer.includes(0)) {
    return null
  }
  try {
    // Reject non-UTF-8 multi-megabyte buffers quickly on a 64KB streaming prefix
    // before decoding the whole file.
    if (buffer.byteLength > UTF8_PROBE_BYTES) {
      new TextDecoder('utf-8', { fatal: true }).decode(
        buffer.subarray(0, UTF8_PROBE_BYTES),
        { stream: true }
      )
    }
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer)
  } catch {
    return null
  }
}

const detectWithCed = (buffer: Buffer): string => {
  const sample = buffer.byteLength > CED_SAMPLE_BYTES
    ? buffer.subarray(0, CED_SAMPLE_BYTES)
    : buffer
  const detected = ced(sample)
  if (CED_ICONV_ENCODINGS[detected]) {
    return CED_ICONV_ENCODINGS[detected]
  }
  return detected.toLowerCase().replace(/[-_]/g, '')
}

export const guessEncoding = (buffer: Buffer, autoGuessEncoding: boolean): Encoding => {
  const isBom = false
  let encoding = 'utf8'

  for (const [key, value] of Object.entries(BOM_ENCODINGS)) {
    if (checkSequence(buffer, value)) {
      return { encoding: key, isBom: true }
    }
  }

  if (autoGuessEncoding) {
    // A file that is already valid UTF-8 must be decoded as UTF-8, regardless
    // of what `ced` heuristically guesses (#3151).
    if (tryDecodeUtf8(buffer) !== null) {
      return { encoding: 'utf8', isBom }
    }
    encoding = detectWithCed(buffer)
  }
  return { encoding, isBom }
}

/**
 * Detect encoding and reuse the validated UTF-8 decoded string when possible so
 * large UTF-8 files are not decoded twice.
 */
export const detectEncodingAndDecodeUtf8 = (
  buffer: Buffer,
  autoGuessEncoding: boolean
): { encoding: Encoding; decodedText?: string } => {
  for (const [key, value] of Object.entries(BOM_ENCODINGS)) {
    if (checkSequence(buffer, value)) {
      return { encoding: { encoding: key, isBom: true } }
    }
  }

  if (autoGuessEncoding) {
    const decodedText = tryDecodeUtf8(buffer)
    if (decodedText !== null) {
      return { encoding: { encoding: 'utf8', isBom: false }, decodedText }
    }
    return { encoding: { encoding: detectWithCed(buffer), isBom: false } }
  }

  return { encoding: { encoding: 'utf8', isBom: false } }
}
