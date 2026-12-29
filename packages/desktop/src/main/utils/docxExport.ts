import fs from 'node:fs/promises'
import path from 'node:path'
import zlib from 'node:zlib'

export interface DiagramImagePayload {
  base64: string
  width: number
  height: number
}

export interface DocxExportOptions {
  baseDir?: string
  title?: string
  diagramImages?: Array<DiagramImagePayload | null>
}

/* ─────────────────────────── Minimal Standard ZIP Writer ─────────────────────────── */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    }
    table[n] = c >>> 0
  }
  return table
})()

function crc32(buf: Buffer): number {
  const nativeCrc32 = (zlib as unknown as { crc32?: (data: Buffer) => number }).crc32
  if (typeof nativeCrc32 === 'function') {
    return nativeCrc32(buf) >>> 0
  }
  let crc = 0xffffffff
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]!) & 0xff]! ^ (crc >>> 8)
  }
  return (crc ^ 0xffffffff) >>> 0
}

function buildZip(entries: Array<{ name: string; data: Buffer }>): Buffer {
  const localParts: Buffer[] = []
  const centralParts: Buffer[] = []
  let offset = 0

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, 'utf8')
    const raw = entry.data
    const compressed = zlib.deflateRawSync(raw)
    const checksum = crc32(raw)

    const localHeader = Buffer.alloc(30)
    localHeader.writeUInt32LE(0x04034b50, 0) // local file header signature
    localHeader.writeUInt16LE(20, 4) // version needed
    localHeader.writeUInt16LE(0x0800, 6) // UTF-8 flag
    localHeader.writeUInt16LE(8, 8) // deflate
    localHeader.writeUInt16LE(0, 10)
    localHeader.writeUInt16LE(0, 12)
    localHeader.writeUInt32LE(checksum, 14)
    localHeader.writeUInt32LE(compressed.length, 18)
    localHeader.writeUInt32LE(raw.length, 22)
    localHeader.writeUInt16LE(nameBuf.length, 26)
    localHeader.writeUInt16LE(0, 28)

    localParts.push(localHeader, nameBuf, compressed)

    const centralHeader = Buffer.alloc(46)
    centralHeader.writeUInt32LE(0x02014b50, 0) // central file header signature
    centralHeader.writeUInt16LE(20, 4)
    centralHeader.writeUInt16LE(20, 6)
    centralHeader.writeUInt16LE(0x0800, 8)
    centralHeader.writeUInt16LE(8, 10)
    centralHeader.writeUInt16LE(0, 12)
    centralHeader.writeUInt16LE(0, 14)
    centralHeader.writeUInt32LE(checksum, 16)
    centralHeader.writeUInt32LE(compressed.length, 20)
    centralHeader.writeUInt32LE(raw.length, 24)
    centralHeader.writeUInt16LE(nameBuf.length, 28)
    centralHeader.writeUInt16LE(0, 30)
    centralHeader.writeUInt16LE(0, 32)
    centralHeader.writeUInt16LE(0, 34)
    centralHeader.writeUInt16LE(0, 36)
    centralHeader.writeUInt32LE(0, 38)
    centralHeader.writeUInt32LE(offset, 42)

    centralParts.push(centralHeader, nameBuf)
    offset += localHeader.length + nameBuf.length + compressed.length
  }

  const centralDir = Buffer.concat(centralParts)
  const eocd = Buffer.alloc(22)
  eocd.writeUInt32LE(0x06054b50, 0)
  eocd.writeUInt16LE(0, 4)
  eocd.writeUInt16LE(0, 6)
  eocd.writeUInt16LE(entries.length, 8)
  eocd.writeUInt16LE(entries.length, 10)
  eocd.writeUInt32LE(centralDir.length, 12)
  eocd.writeUInt32LE(offset, 16)
  eocd.writeUInt16LE(0, 20)

  return Buffer.concat([...localParts, centralDir, eocd])
}

/* ─────────────────────────── OOXML Helpers ─────────────────────────── */

// Strip XML 1.0 illegal control characters (0x00-0x08, 0x0B, 0x0C, 0x0E-0x1F, 0xFFFE, 0xFFFF)
// so code blocks or pasted text with e.g. ANSI escape sequences never produce a corrupt .docx.
// eslint-disable-next-line no-control-regex
const XML_ILLEGAL_CHAR_REG = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g

function xmlEsc(str: string): string {
  return str
    .replace(XML_ILLEGAL_CHAR_REG, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

interface RelEntry {
  id: string
  type: string
  target: string
  external?: boolean
}

interface MediaEntry {
  name: string
  ext: string
  data: Buffer
}

interface BuildContext {
  rels: RelEntry[]
  media: MediaEntry[]
  nextRelId: number
  nextDocPrId: number
}

function addHyperlinkRel(ctx: BuildContext, url: string): string {
  const id = `rId${ctx.nextRelId++}`
  ctx.rels.push({
    id,
    type: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink',
    target: url,
    external: true
  })
  return id
}

function addImageRel(ctx: BuildContext, ext: string, data: Buffer): string {
  const index = ctx.media.length + 1
  const cleanExt = ext.replace(/^\./, '').toLowerCase()
  const name = `image${index}.${cleanExt}`
  ctx.media.push({ name, ext: cleanExt, data })
  const id = `rId${ctx.nextRelId++}`
  ctx.rels.push({
    id,
    type: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/image',
    target: `media/${name}`
  })
  return id
}

interface RunStyle {
  bold?: boolean
  italic?: boolean
  strike?: boolean
  highlight?: boolean
  color?: string
  font?: string
  size?: number
  shading?: string
  underline?: boolean
}

function makeRun(text: string, style: RunStyle = {}): string {
  const font = style.font ?? 'Microsoft YaHei'
  const size = style.size ?? 22
  const rPrParts: string[] = [
    `<w:rFonts w:ascii="${xmlEsc(font)}" w:hAnsi="${xmlEsc(font)}" w:eastAsia="Microsoft YaHei" w:cs="${xmlEsc(font)}"/>`,
    `<w:sz w:val="${size}"/><w:szCs w:val="${size}"/>`
  ]
  if (style.bold) rPrParts.push('<w:b/><w:bCs/>')
  if (style.italic) rPrParts.push('<w:i/><w:iCs/>')
  if (style.strike) rPrParts.push('<w:strike/>')
  if (style.underline) rPrParts.push('<w:u w:val="single"/>')
  if (style.color) rPrParts.push(`<w:color w:val="${style.color}"/>`)
  if (style.highlight) rPrParts.push('<w:highlight w:val="yellow"/>')
  if (style.shading) rPrParts.push(`<w:shd w:val="clear" w:color="auto" w:fill="${style.shading}"/>`)

  return `<w:r><w:rPr>${rPrParts.join('')}</w:rPr><w:t xml:space="preserve">${xmlEsc(text)}</w:t></w:r>`
}

function renderInlineXml(text: string, ctx: BuildContext, style: RunStyle = {}): string {
  const parts: string[] = []
  let i = 0
  let buf = ''

  const flush = (): void => {
    if (!buf) return
    parts.push(makeRun(buf, style))
    buf = ''
  }

  while (i < text.length) {
    if (text[i] === '\\' && i + 1 < text.length) {
      buf += text[i + 1]
      i += 2
      continue
    }

    // Inline code `...`
    if (text[i] === '`') {
      const end = text.indexOf('`', i + 1)
      if (end > i) {
        flush()
        parts.push(
          makeRun(text.slice(i + 1, end), {
            ...style,
            font: 'Consolas',
            size: 20,
            color: '333333',
            shading: 'F3F4F4'
          })
        )
        i = end + 1
        continue
      }
    }

    // Inline math $...$
    if (text[i] === '$' && text[i + 1] !== '$') {
      const end = text.indexOf('$', i + 1)
      if (end > i + 1) {
        flush()
        parts.push(
          makeRun(text.slice(i + 1, end), {
            ...style,
            italic: true,
            font: 'Cambria Math',
            size: 22,
            color: '222222'
          })
        )
        i = end + 1
        continue
      }
    }

    // Inline image ![alt](src) inside a paragraph — render clean placeholder instead of broken hyperlink
    if (text[i] === '!' && text[i + 1] === '[') {
      const closeBracket = text.indexOf(']', i + 2)
      if (closeBracket > i + 1 && text[closeBracket + 1] === '(') {
        const closeParen = text.indexOf(')', closeBracket + 2)
        if (closeParen > closeBracket + 1) {
          const alt = text.slice(i + 2, closeBracket)
          const src = text.slice(closeBracket + 2, closeParen).trim()
          flush()
          parts.push(
            makeRun(`[图片: ${alt || src}]`, {
              ...style,
              italic: true,
              color: '666666'
            })
          )
          i = closeParen + 1
          continue
        }
      }
    }

    // Link [label](url)
    if (text[i] === '[') {
      const closeBracket = text.indexOf(']', i + 1)
      if (closeBracket > i && text[closeBracket + 1] === '(') {
        const closeParen = text.indexOf(')', closeBracket + 2)
        if (closeParen > closeBracket + 1) {
          const label = text.slice(i + 1, closeBracket)
          const href = text.slice(closeBracket + 2, closeParen).trim()
          flush()
          const runXml = makeRun(label || href, {
            ...style,
            color: '4183C4',
            underline: true
          })
          if (/^https?:\/\//i.test(href) || /^mailto:/i.test(href)) {
            const rId = addHyperlinkRel(ctx, href)
            parts.push(`<w:hyperlink r:id="${rId}" w:history="1">${runXml}</w:hyperlink>`)
          } else {
            parts.push(runXml)
          }
          i = closeParen + 1
          continue
        }
      }
    }

    // Bold **...** or __...__
    if (text.startsWith('**', i) || text.startsWith('__', i)) {
      const delim = text.slice(i, i + 2)
      const end = text.indexOf(delim, i + 2)
      if (end > i + 2) {
        flush()
        parts.push(renderInlineXml(text.slice(i + 2, end), ctx, { ...style, bold: true }))
        i = end + 2
        continue
      }
    }

    // Strikethrough ~~...~~
    if (text.startsWith('~~', i)) {
      const end = text.indexOf('~~', i + 2)
      if (end > i + 2) {
        flush()
        parts.push(renderInlineXml(text.slice(i + 2, end), ctx, { ...style, strike: true }))
        i = end + 2
        continue
      }
    }

    // Highlight ==...==
    if (text.startsWith('==', i)) {
      const end = text.indexOf('==', i + 2)
      if (end > i + 2) {
        flush()
        parts.push(renderInlineXml(text.slice(i + 2, end), ctx, { ...style, highlight: true }))
        i = end + 2
        continue
      }
    }

    // Italic *...* or _..._ (avoid italicizing intraword underscores like foo_bar_baz)
    if ((text[i] === '*' || text[i] === '_') && text[i + 1] !== text[i] && text[i + 1] !== ' ') {
      const delim = text[i]!
      const prevChar = i > 0 ? text[i - 1]! : ''
      const isIntrawordUnderscore = delim === '_' && /[A-Za-z0-9]/.test(prevChar)
      if (!isIntrawordUnderscore) {
        const end = text.indexOf(delim, i + 1)
        const nextChar = end >= 0 && end + 1 < text.length ? text[end + 1]! : ''
        const endsIntrawordUnderscore = delim === '_' && /[A-Za-z0-9]/.test(nextChar)
        if (end > i + 1 && text[end - 1] !== ' ' && !endsIntrawordUnderscore) {
          flush()
          parts.push(renderInlineXml(text.slice(i + 1, end), ctx, { ...style, italic: true }))
          i = end + 1
          continue
        }
      }
    }

    buf += text[i]
    i++
  }

  flush()
  return parts.join('')
}

function splitTableRow(line: string): string[] {
  let trimmed = line.trim()
  if (trimmed.startsWith('|')) trimmed = trimmed.slice(1)
  if (trimmed.endsWith('|') && !trimmed.endsWith('\\|')) trimmed = trimmed.slice(0, -1)

  const cells: string[] = []
  let cur = ''
  let inCode = false
  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i]!
    if (ch === '\\' && trimmed[i + 1] === '|') {
      cur += '|'
      i++
      continue
    }
    if (ch === '`') {
      inCode = !inCode
      cur += ch
      continue
    }
    if (ch === '|' && !inCode) {
      cells.push(cur.trim())
      cur = ''
      continue
    }
    cur += ch
  }
  cells.push(cur.trim())
  return cells
}

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim()
  if (!trimmed.includes('|') && !trimmed.includes('-')) return false
  const cells = splitTableRow(trimmed)
  return cells.length > 0 && cells.every((c) => /^:?-{1,}:?$/.test(c))
}

function parseTableAlignments(line: string): Array<'left' | 'center' | 'right'> {
  return splitTableRow(line).map((cell) => {
    const l = cell.startsWith(':')
    const r = cell.endsWith(':')
    if (l && r) return 'center'
    if (r) return 'right'
    return 'left'
  })
}

function getImageDimensions(buf: Buffer): { width: number; height: number } | null {
  if (buf.length >= 24 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    const width = buf.readUInt32BE(16)
    const height = buf.readUInt32BE(20)
    return width > 0 && height > 0 ? { width, height } : null
  }
  if (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    let offset = 2
    while (offset + 9 < buf.length) {
      if (buf[offset] !== 0xff) break
      const marker = buf[offset + 1]!
      const size = buf.readUInt16BE(offset + 2)
      if (marker === 0xc0 || marker === 0xc2) {
        const height = buf.readUInt16BE(offset + 5)
        const width = buf.readUInt16BE(offset + 7)
        return width > 0 && height > 0 ? { width, height } : null
      }
      if (size < 2) break
      offset += 2 + size
    }
  }
  return null
}

function safeDecodeURIComponent(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

function extractImageSrc(raw: string): string {
  const trimmed = raw.trim()
  if (trimmed.startsWith('<')) {
    const closeAngle = trimmed.indexOf('>')
    if (closeAngle > 1) return trimmed.slice(1, closeAngle).trim()
  }
  // Strip optional Markdown image title: `path "title"` or `path 'title'`
  return trimmed.replace(/\s+(?:"[^"]*"|'[^']*')\s*$/, '').trim()
}

async function renderImageParagraphXml(
  alt: string,
  src: string,
  ctx: BuildContext,
  baseDir?: string
): Promise<string> {
  const cleanedSrc = extractImageSrc(src)
  if (!cleanedSrc || /^https?:\/\//i.test(cleanedSrc)) {
    return `<w:p><w:pPr><w:spacing w:before="120" w:after="120"/></w:pPr>${makeRun(`[图片: ${alt || cleanedSrc}]`, { italic: true, color: '666666', size: 20 })}</w:p>`
  }

  let resolved = cleanedSrc
  if (resolved.startsWith('file://')) {
    resolved = safeDecodeURIComponent(resolved.replace(/^file:\/\/\/?/, ''))
    if (!/^[a-zA-Z]:/.test(resolved) && process.platform !== 'win32') resolved = '/' + resolved
  } else if (!path.isAbsolute(resolved) && baseDir) {
    resolved = path.resolve(baseDir, safeDecodeURIComponent(resolved))
  } else {
    resolved = safeDecodeURIComponent(resolved)
  }

  const ext = path.extname(resolved).toLowerCase()
  if (!['.png', '.jpg', '.jpeg', '.gif', '.bmp'].includes(ext)) {
    return `<w:p><w:pPr><w:spacing w:before="120" w:after="120"/></w:pPr>${makeRun(`[图片: ${alt || path.basename(resolved)}]`, { italic: true, color: '666666', size: 20 })}</w:p>`
  }

  try {
    const data = await fs.readFile(resolved)
    const dims = getImageDimensions(data)
    const maxPx = 540
    let pxW = Math.max(1, dims?.width ?? 480)
    let pxH = Math.max(1, dims?.height ?? 300)
    if (pxW > maxPx) {
      const ratio = maxPx / pxW
      pxW = maxPx
      pxH = Math.max(40, Math.round(pxH * ratio))
    }
    const cx = pxW * 9525
    const cy = pxH * 9525
    const rId = addImageRel(ctx, ext === '.jpeg' ? '.jpg' : ext, data)
    const docPrId = ctx.nextDocPrId++
    const safeName = xmlEsc(alt || path.basename(resolved))

    return `<w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="140" w:after="140"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${docPrId}" name="${safeName}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${docPrId}" name="${safeName}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`
  } catch {
    return `<w:p><w:pPr><w:spacing w:before="100" w:after="100"/></w:pPr>${makeRun(`[图片未找到: ${alt || cleanedSrc}]`, { italic: true, color: '888888', size: 20 })}</w:p>`
  }
}

function renderCodeBlockXml(codeLines: string[], lang: string): string {
  const parts: string[] = []
  if (lang) {
    parts.push(
      `<w:p><w:pPr><w:spacing w:before="140" w:after="0"/><w:shd w:val="clear" w:color="auto" w:fill="ECEFF2"/><w:pBdr><w:top w:val="single" w:sz="6" w:space="4" w:color="DFE2E5"/><w:left w:val="single" w:sz="6" w:space="8" w:color="DFE2E5"/><w:right w:val="single" w:sz="6" w:space="8" w:color="DFE2E5"/></w:pBdr></w:pPr>${makeRun(lang.toUpperCase(), { bold: true, font: 'Consolas', size: 16, color: '6A737D' })}</w:p>`
    )
  }

  const runsXml = (codeLines.length > 0 ? codeLines : [' '])
    .map((line, idx) => {
      const br = idx > 0 ? '<w:r><w:br/></w:r>' : ''
      return br + makeRun(line, { font: 'Consolas', size: 19, color: '24292E' })
    })
    .join('')

  const topBorder = lang ? '' : '<w:top w:val="single" w:sz="6" w:space="6" w:color="DFE2E5"/>'
  parts.push(
    `<w:p><w:pPr><w:spacing w:before="${lang ? 0 : 140}" w:after="160" w:line="276" w:lineRule="auto"/><w:shd w:val="clear" w:color="auto" w:fill="F8F8F8"/><w:pBdr>${topBorder}<w:bottom w:val="single" w:sz="6" w:space="6" w:color="DFE2E5"/><w:left w:val="single" w:sz="6" w:space="8" w:color="DFE2E5"/><w:right w:val="single" w:sz="6" w:space="8" w:color="DFE2E5"/></w:pBdr></w:pPr>${runsXml}</w:p>`
  )
  return parts.join('')
}

function renderMathBlockXml(mathLines: string[]): string {
  const runsXml = (mathLines.length > 0 ? mathLines : [' '])
    .map((line, idx) => {
      const br = idx > 0 ? '<w:r><w:br/></w:r>' : ''
      return br + makeRun(line, { italic: true, font: 'Cambria Math', size: 22, color: '222222' })
    })
    .join('')

  return `<w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="160" w:after="160" w:line="300" w:lineRule="auto"/><w:shd w:val="clear" w:color="auto" w:fill="FAFAFA"/><w:pBdr><w:top w:val="single" w:sz="4" w:space="6" w:color="E7EAED"/><w:bottom w:val="single" w:sz="4" w:space="6" w:color="E7EAED"/></w:pBdr></w:pPr>${runsXml}</w:p>`
}

const DIAGRAM_LANGS = new Set(['mermaid', 'flowchart', 'sequence', 'plantuml', 'vega-lite'])

function renderEmbeddedPngParagraphXml(
  img: DiagramImagePayload,
  label: string,
  ctx: BuildContext
): string {
  const data = Buffer.from(img.base64, 'base64')
  const maxPx = 560
  let pxW = Math.max(80, img.width || 520)
  let pxH = Math.max(40, img.height || 300)
  if (pxW > maxPx) {
    const ratio = maxPx / pxW
    pxW = maxPx
    pxH = Math.max(40, Math.round(pxH * ratio))
  }
  const cx = pxW * 9525
  const cy = pxH * 9525
  const rId = addImageRel(ctx, '.png', data)
  const docPrId = ctx.nextDocPrId++
  const safeName = xmlEsc(label || 'diagram')

  return `<w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="140" w:after="160"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${docPrId}" name="${safeName}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${docPrId}" name="${safeName}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`
}

const HEADING_SIZES = [40, 32, 26, 24, 22, 20] as const

export async function markdownToDocxBuffer(
  markdown: string,
  options: DocxExportOptions = {}
): Promise<Buffer> {
  const ctx: BuildContext = {
    rels: [
      {
        id: 'rId1',
        type: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles',
        target: 'styles.xml'
      }
    ],
    media: [],
    nextRelId: 2,
    nextDocPrId: 1
  }

  const lines = markdown.replace(/\r\n?/g, '\n').split('\n')
  const bodyBlocks: string[] = []
  let diagramCursor = 0
  let i = 0

  // Skip YAML frontmatter (must contain at least one key: value line and close before blank+document content)
  if (lines[0]?.trim() === '---' && lines.length > 2 && lines[1]!.trim() !== '') {
    let end = 1
    let hasYamlMapping = false
    while (end < lines.length && lines[end]!.trim() !== '---' && lines[end]!.trim() !== '...') {
      if (/^[A-Za-z0-9_-]+\s*:/.test(lines[end]!.trim())) {
        hasYamlMapping = true
      }
      end++
    }
    if (hasYamlMapping && end < lines.length) i = end + 1
  }

  while (i < lines.length) {
    const line = lines[i]!
    const trimmed = line.trim()

    if (!trimmed) {
      i++
      continue
    }

    // Fenced code / diagram block
    const fenceMatch = /^(`{3,}|~{3,})\s*([^\s`]*)/.exec(trimmed)
    if (fenceMatch) {
      const marker = fenceMatch[1]!
      const lang = fenceMatch[2] ?? ''
      const closingFenceReg = new RegExp(`^${marker[0]}{${marker.length},}\\s*$`)
      const codeLines: string[] = []
      i++
      while (i < lines.length && !closingFenceReg.test(lines[i]!.trim())) {
        codeLines.push(lines[i]!)
        i++
      }
      if (i < lines.length) i++
      if (DIAGRAM_LANGS.has(lang.toLowerCase())) {
        const captured = options.diagramImages?.[diagramCursor++]
        if (captured?.base64) {
          bodyBlocks.push(renderEmbeddedPngParagraphXml(captured, `${lang}-diagram-${diagramCursor}`, ctx))
        } else {
          bodyBlocks.push(renderCodeBlockXml(codeLines, lang))
        }
      } else {
        bodyBlocks.push(renderCodeBlockXml(codeLines, lang))
      }
      continue
    }

    // Block math $$ ... $$
    if (trimmed.startsWith('$$')) {
      const mathLines: string[] = []
      if (trimmed.length > 4 && trimmed.endsWith('$$')) {
        mathLines.push(trimmed.slice(2, -2).trim())
        i++
      } else {
        const rest = trimmed.slice(2).trim()
        if (rest) mathLines.push(rest)
        i++
        while (i < lines.length && !lines[i]!.trim().endsWith('$$')) {
          mathLines.push(lines[i]!)
          i++
        }
        if (i < lines.length) {
          const closing = lines[i]!.trim().slice(0, -2).trim()
          if (closing) mathLines.push(closing)
          i++
        }
      }
      bodyBlocks.push(renderMathBlockXml(mathLines))
      continue
    }

    // Horizontal rule
    if (/^(?:[-*_]\s*){3,}$/.test(trimmed)) {
      bodyBlocks.push(
        '<w:p><w:pPr><w:spacing w:before="160" w:after="160"/><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="E0E0E0"/></w:pBdr></w:pPr></w:p>'
      )
      i++
      continue
    }

    // ATX headings
    const headingMatch = /^(#{1,6})\s+(.+?)(?:\s+#+\s*)?$/.exec(trimmed)
    if (headingMatch) {
      const level = Math.min(headingMatch[1]!.length, 6)
      const headingText = headingMatch[2]!.trim()
      const size = HEADING_SIZES[level - 1]!
      const color = level === 6 ? '777777' : '222222'
      const bottomRule =
        level <= 2
          ? '<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="4" w:color="EEEEEE"/></w:pBdr>'
          : ''
      bodyBlocks.push(
        `<w:p><w:pPr><w:pStyle w:val="Heading${level}"/><w:spacing w:before="${level === 1 ? 280 : 220}" w:after="120"/>${bottomRule}</w:pPr>${renderInlineXml(headingText, ctx, { bold: true, size, color })}</w:p>`
      )
      i++
      continue
    }

    // Standalone image
    const imgMatch = /^!\[([^\]]*)\]\(([^)]+)\)\s*$/.exec(trimmed)
    if (imgMatch) {
      bodyBlocks.push(await renderImageParagraphXml(imgMatch[1] ?? '', imgMatch[2] ?? '', ctx, options.baseDir))
      i++
      continue
    }

    // Markdown table
    if (trimmed.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1]!)) {
      const headers = splitTableRow(line)
      const aligns = parseTableAlignments(lines[i + 1]!)
      i += 2
      const rows: string[][] = []
      while (i < lines.length && lines[i]!.trim().includes('|') && lines[i]!.trim().length > 0) {
        rows.push(splitTableRow(lines[i]!))
        i++
      }
      let colCount = headers.length
      for (const r of rows) {
        if (r.length > colCount) colCount = r.length
      }
      const renderRow = (cells: string[], isHeader: boolean, rowIdx: number): string => {
        const fill = isHeader ? 'F3F4F6' : rowIdx % 2 === 1 ? 'FAFAFA' : 'FFFFFF'
        const trPr = isHeader ? '<w:trPr><w:tblHeader/></w:trPr>' : ''
        const tcs = Array.from({ length: colCount }, (_, colIdx) => {
          const text = cells[colIdx] ?? ''
          const jc = aligns[colIdx] ?? 'left'
          return `<w:tc><w:tcPr><w:shd w:val="clear" w:color="auto" w:fill="${fill}"/><w:tcMar><w:top w:w="80" w:type="dxa"/><w:bottom w:w="80" w:type="dxa"/><w:left w:w="120" w:type="dxa"/><w:right w:w="120" w:type="dxa"/></w:tcMar></w:tcPr><w:p><w:pPr><w:jc w:val="${jc}"/><w:spacing w:before="0" w:after="0"/></w:pPr>${renderInlineXml(text, ctx, { bold: isHeader })}</w:p></w:tc>`
        }).join('')
        return `<w:tr>${trPr}${tcs}</w:tr>`
      }

      const tblBorders =
        '<w:tblBorders><w:top w:val="single" w:sz="4" w:space="0" w:color="DFE2E5"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="DFE2E5"/><w:left w:val="single" w:sz="4" w:space="0" w:color="DFE2E5"/><w:right w:val="single" w:sz="4" w:space="0" w:color="DFE2E5"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="DFE2E5"/><w:insideV w:val="single" w:sz="4" w:space="0" w:color="DFE2E5"/></w:tblBorders>'
      const tblXml = `<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/>${tblBorders}</w:tblPr>${renderRow(headers, true, 0)}${rows.map((r, idx) => renderRow(r, false, idx)).join('')}</w:tbl><w:p><w:pPr><w:spacing w:before="0" w:after="80"/></w:pPr></w:p>`
      bodyBlocks.push(tblXml)
      continue
    }

    // Blockquote / GitHub Alert
    if (trimmed.startsWith('>')) {
      const qLines: string[] = []
      while (i < lines.length && lines[i]!.trim().startsWith('>')) {
        qLines.push(lines[i]!.trim().replace(/^>\s?/, ''))
        i++
      }
      const alertMatch = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*$/i.exec(qLines[0] ?? '')
      let borderColor = 'DFE2E5'
      if (alertMatch) {
        const alertType = alertMatch[1]!.toUpperCase()
        const colors: Record<string, string> = {
          NOTE: '0969DA',
          TIP: '1A7F37',
          IMPORTANT: '8250DF',
          WARNING: '9A6700',
          CAUTION: 'CF222E'
        }
        borderColor = colors[alertType] ?? '0969DA'
        qLines[0] = `**${alertType}**`
      }
      for (const qLine of qLines) {
        if (!qLine.trim()) continue
        bodyBlocks.push(
          `<w:p><w:pPr><w:ind w:left="320"/><w:spacing w:before="60" w:after="60"/><w:pBdr><w:left w:val="single" w:sz="18" w:space="10" w:color="${borderColor}"/></w:pBdr></w:pPr>${renderInlineXml(qLine, ctx, { color: '555555' })}</w:p>`
        )
      }
      continue
    }

    // Task list
    const taskMatch = /^(\s*)[-*+]\s+\[([ xX])\]\s+(.*)$/.exec(line)
    if (taskMatch) {
      const level = Math.floor((taskMatch[1]?.length ?? 0) / 2)
      const checked = taskMatch[2]!.toLowerCase() === 'x'
      const left = 360 + level * 280
      bodyBlocks.push(
        `<w:p><w:pPr><w:ind w:left="${left}" w:hanging="220"/><w:spacing w:before="40" w:after="60"/></w:pPr>${makeRun(checked ? '☑ ' : '☐ ', { font: 'Segoe UI Symbol', color: checked ? '4183C4' : '666666' })}${renderInlineXml(taskMatch[3] ?? '', ctx, { strike: checked })}</w:p>`
      )
      i++
      continue
    }

    // Bullet list
    const bulletMatch = /^(\s*)[-*+]\s+(.*)$/.exec(line)
    if (bulletMatch) {
      const level = Math.floor((bulletMatch[1]?.length ?? 0) / 2)
      const marker = level === 0 ? '• ' : level === 1 ? '◦ ' : '▪ '
      const left = 360 + level * 280
      bodyBlocks.push(
        `<w:p><w:pPr><w:ind w:left="${left}" w:hanging="200"/><w:spacing w:before="40" w:after="60"/></w:pPr>${makeRun(marker, { color: '555555' })}${renderInlineXml(bulletMatch[2] ?? '', ctx)}</w:p>`
      )
      i++
      continue
    }

    // Ordered list
    const orderedMatch = /^(\s*)(\d+[.)])\s+(.*)$/.exec(line)
    if (orderedMatch) {
      const level = Math.floor((orderedMatch[1]?.length ?? 0) / 2)
      const left = 400 + level * 280
      bodyBlocks.push(
        `<w:p><w:pPr><w:ind w:left="${left}" w:hanging="240"/><w:spacing w:before="40" w:after="60"/></w:pPr>${makeRun(`${orderedMatch[2]} `, { bold: true, color: '555555' })}${renderInlineXml(orderedMatch[3] ?? '', ctx)}</w:p>`
      )
      i++
      continue
    }

    // Paragraph
    const paraLines = [trimmed]
    i++
    while (
      i < lines.length &&
      lines[i]!.trim().length > 0 &&
      !/^(?:#{1,6}\s|```|~~~|\$\$|>|[-*+]\s|\d+[.)]\s|!\[|(?:[-*_]\s*){3,}$)/.test(lines[i]!.trim()) &&
      !(lines[i]!.trim().includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1]!))
    ) {
      paraLines.push(lines[i]!.trim())
      i++
    }
    bodyBlocks.push(
      `<w:p><w:pPr><w:spacing w:before="80" w:after="120" w:line="340" w:lineRule="auto"/></w:pPr>${renderInlineXml(paraLines.join(' '), ctx)}</w:p>`
    )
  }

  const documentXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    '<w:body>' +
    (bodyBlocks.length > 0 ? bodyBlocks.join('') : '<w:p/>') +
    '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr>' +
    '</w:body></w:document>'

  const stylesXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
    '<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Microsoft YaHei" w:hAnsi="Microsoft YaHei" w:eastAsia="Microsoft YaHei" w:cs="Microsoft YaHei"/><w:color w:val="333333"/><w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr></w:rPrDefault></w:docDefaults>' +
    [1, 2, 3, 4, 5, 6]
      .map(
        (lvl) =>
          `<w:style w:type="paragraph" w:styleId="Heading${lvl}"><w:name w:val="heading ${lvl}"/><w:pPr><w:outlineLvl w:val="${lvl - 1}"/></w:pPr><w:rPr><w:b/><w:sz w:val="${HEADING_SIZES[lvl - 1]}"/><w:szCs w:val="${HEADING_SIZES[lvl - 1]}"/></w:rPr></w:style>`
      )
      .join('') +
    '</w:styles>'

  const docRelsXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    ctx.rels
      .map(
        (r) =>
          `<Relationship Id="${r.id}" Type="${r.type}" Target="${xmlEsc(r.target)}"${r.external ? ' TargetMode="External"' : ''}/>`
      )
      .join('') +
    '</Relationships>'

  const rootRelsXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
    '</Relationships>'

  const imageDefaults = [
    '<Default Extension="png" ContentType="image/png"/>',
    '<Default Extension="jpg" ContentType="image/jpeg"/>',
    '<Default Extension="gif" ContentType="image/gif"/>',
    '<Default Extension="bmp" ContentType="image/bmp"/>'
  ].join('')

  const contentTypesXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    imageDefaults +
    '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
    '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
    '</Types>'

  const zipEntries: Array<{ name: string; data: Buffer }> = [
    { name: '[Content_Types].xml', data: Buffer.from(contentTypesXml, 'utf8') },
    { name: '_rels/.rels', data: Buffer.from(rootRelsXml, 'utf8') },
    { name: 'word/document.xml', data: Buffer.from(documentXml, 'utf8') },
    { name: 'word/styles.xml', data: Buffer.from(stylesXml, 'utf8') },
    { name: 'word/_rels/document.xml.rels', data: Buffer.from(docRelsXml, 'utf8') },
    ...ctx.media.map((m) => ({ name: `word/media/${m.name}`, data: m.data }))
  ]

  return buildZip(zipEntries)
}
