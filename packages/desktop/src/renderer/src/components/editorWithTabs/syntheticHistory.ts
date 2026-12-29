// Save tracking uses content IDs because engine undo depth is reused for divergent edits.
// Each distinct document gets a fresh ID; revisiting saved content restores its saved ID.
// The store consumes a single-entry history containing that ID, separately from engine undo.

// Ignore trailing newlines without slicing/allocating on large documents.
const trimmedLength = (content: string): number => {
  let end = content.length
  while (end > 0) {
    const code = content.charCodeAt(end - 1)
    if (code === 10 || code === 13) end--
    else break
  }
  return end
}

// Dual 32-bit FNV-1a / Murmur-mixed 64-bit content hash using pure 32-bit Math.imul:
// zero heap allocations per character (avoids millions of BigInt objects on large files).
const hashContent = (content: string): string => {
  const len = trimmedLength(content)
  let h1 = 0x811c9dc5
  let h2 = 0xdeadbeef ^ len
  for (let i = 0; i < len; i++) {
    const c = content.charCodeAt(i)
    h1 = Math.imul(h1 ^ c, 0x01000193)
    h2 = Math.imul(h2 ^ (c + (i & 0xff)), 0x85ebca6b)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 0x85ebca6b)
  h1 = Math.imul(h1 ^ (h1 >>> 13), 0xc2b2ae35) ^ (h1 >>> 16)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 0x27d4eb2d)
  h2 = Math.imul(h2 ^ (h2 >>> 15), 0x165667b1) ^ (h2 >>> 16)
  return `${len}:${(h1 >>> 0).toString(16)}:${(h2 >>> 0).toString(16)}`
}

export interface IFileHistoryLike {
  stack: Array<{ id: number | string; [key: string]: unknown }>
  index: number
  lastEditIndex: number
  lastInitIndex: number
}

// Per-tab content IDs; reset baseline to ID 0 after setContent clears engine history.
export class SyntheticHistory {
  private counter = 0
  private readonly idByContent = new Map<string, number>()

  constructor(baselineContent: string = '') {
    this.idByContent.set(hashContent(baselineContent), 0)
  }

  // Revisiting content reuses its original ID, including after undo or redo.
  idFor(content: string): number {
    const key = hashContent(content)
    let id = this.idByContent.get(key)
    if (id === undefined) {
      id = ++this.counter
      this.idByContent.set(key, id)
    }
    return id
  }

  // Only stack[lastEditIndex].id is read for save tracking; other fields preserve its contract.
  build(content: string): IFileHistoryLike {
    return {
      stack: [{ id: this.idFor(content) }],
      index: 0,
      lastEditIndex: 0,
      lastInitIndex: -1
    }
  }
}
