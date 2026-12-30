<template>
  <div
    v-if="visible"
    ref="barRef"
    class="studio-table-bar"
    :style="barStyle"
    @mousedown.prevent
  >
    <span class="table-dim-badge">{{ rowCount }} × {{ colCount }}</span>
    <span class="bar-sep" />

    <button
      type="button"
      class="bar-btn"
      :class="{ active: currentAlign === 'left' }"
      title="左对齐"
      aria-label="左对齐"
      @click="alignColumn('left')"
    >
      <svg
        viewBox="0 0 16 16"
        width="13"
        height="13"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
      >
        <line x1="2" y1="3.5" x2="14" y2="3.5" />
        <line x1="2" y1="7.5" x2="10" y2="7.5" />
        <line x1="2" y1="11.5" x2="13" y2="11.5" />
      </svg>
    </button>
    <button
      type="button"
      class="bar-btn"
      :class="{ active: currentAlign === 'center' }"
      title="居中对齐"
      aria-label="居中对齐"
      @click="alignColumn('center')"
    >
      <svg
        viewBox="0 0 16 16"
        width="13"
        height="13"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
      >
        <line x1="2" y1="3.5" x2="14" y2="3.5" />
        <line x1="4" y1="7.5" x2="12" y2="7.5" />
        <line x1="2.5" y1="11.5" x2="13.5" y2="11.5" />
      </svg>
    </button>
    <button
      type="button"
      class="bar-btn"
      :class="{ active: currentAlign === 'right' }"
      title="右对齐"
      aria-label="右对齐"
      @click="alignColumn('right')"
    >
      <svg
        viewBox="0 0 16 16"
        width="13"
        height="13"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
      >
        <line x1="2" y1="3.5" x2="14" y2="3.5" />
        <line x1="6" y1="7.5" x2="14" y2="7.5" />
        <line x1="3" y1="11.5" x2="14" y2="11.5" />
      </svg>
    </button>

    <span class="bar-sep" />

    <button
      type="button"
      class="bar-btn bar-text-btn"
      title="在上方插入行"
      @click="insertRow('before')"
    >
      +上行
    </button>
    <button
      type="button"
      class="bar-btn bar-text-btn"
      title="在下方插入行"
      @click="insertRow('after')"
    >
      +下行
    </button>
    <button
      type="button"
      class="bar-btn bar-text-btn"
      title="在左侧插入列"
      @click="insertColumn('left')"
    >
      +左列
    </button>
    <button
      type="button"
      class="bar-btn bar-text-btn"
      title="在右侧插入列"
      @click="insertColumn('right')"
    >
      +右列
    </button>

    <span class="bar-sep" />

    <button
      type="button"
      class="bar-btn bar-text-btn"
      title="删除当前行"
      @click="removeRow"
    >
      删行
    </button>
    <button
      type="button"
      class="bar-btn bar-text-btn"
      title="删除当前列"
      @click="removeColumn"
    >
      删列
    </button>
    <button
      type="button"
      class="bar-btn bar-danger-btn"
      title="删除表格"
      aria-label="删除表格"
      @click="removeTable"
    >
      <svg
        viewBox="0 0 16 16"
        width="13"
        height="13"
        fill="none"
        stroke="currentColor"
        stroke-width="1.4"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="M2.5 4h11M6 4V2.5h4V4M4.5 4v9.5h7V4" />
      </svg>
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { Muya } from '@muyajs/core'

interface TableCellLike {
  blockName: string
  align?: string
  domNode?: HTMLElement
  outMostBlock?: unknown
  table: {
    domNode?: HTMLElement
    firstChild: {
      length: () => number
      offset: (row: unknown) => number
      children?: { length?: number }
    }
    insertRow: (offset: number) => { setCursor: (a: number, b: number) => void } | null
    insertColumn: (offset: number) => { setCursor: (a: number, b: number) => void } | null
    removeRow: (offset: number) => { setCursor: (a: number, b: number) => void } | null
    removeColumn: (offset: number) => { setCursor: (a: number, b: number) => void } | null
    alignColumn: (offset: number, align: string) => void
    nextContentInContext?: () => { setCursor: (a: number, b: number) => void } | null
    previousContentInContext?: () => { setCursor: (a: number, b: number) => void } | null
    remove: () => void
  }
  row: {
    length: () => number
    offset: (cell: unknown) => number
  }
}

const props = defineProps<{
  editor: Muya | null
  container: HTMLElement | null
  readOnly?: boolean
}>()

const barRef = ref<HTMLElement | null>(null)
const visible = ref(false)
const topPx = ref(0)
const leftPx = ref(0)
const rowCount = ref(0)
const colCount = ref(0)
const currentAlign = ref('none')

let activeCell: TableCellLike | null = null
let activeTableEl: HTMLTableElement | null = null
let rafId: number | null = null

const barStyle = computed(() => ({
  top: `${topPx.value}px`,
  left: `${leftPx.value}px`
}))

const getEditorRoot = (): HTMLElement | null => {
  const muyaDom = (props.editor as unknown as { domNode?: HTMLElement } | null)?.domNode
  return muyaDom ?? props.container ?? null
}

const getWrapperEl = (root: HTMLElement): HTMLElement =>
  (root.closest('.editor-wrapper') as HTMLElement | null) ?? root.parentElement ?? root

const findActiveTableCell = (): { cell: TableCellLike; tableEl: HTMLTableElement } | null => {
  const root = getEditorRoot()
  if (!root) return null

  const sel = window.getSelection()
  const anchorNode = sel?.anchorNode
  if (!anchorNode || !root.contains(anchorNode)) return null

  let curEl: HTMLElement | null = anchorNode.nodeType === Node.ELEMENT_NODE
    ? (anchorNode as HTMLElement)
    : anchorNode.parentElement
  const tableEl = curEl?.closest('table') as HTMLTableElement | null
  if (!tableEl) return null

  while (curEl && curEl !== root) {
    const candidate = (curEl as HTMLElement & { __MUYA_BLOCK__?: TableCellLike }).__MUYA_BLOCK__
    if (candidate && candidate.blockName === 'table.cell' && candidate.outMostBlock) {
      return { cell: candidate, tableEl }
    }
    curEl = curEl.parentElement
  }
  return null
}

const positionBar = (root: HTMLElement, tableEl: HTMLTableElement, remeasure = true): void => {
  const wrapperRect = getWrapperEl(root).getBoundingClientRect()
  const tableRect = tableEl.getBoundingClientRect()

  if (tableRect.bottom < wrapperRect.top + 36 || tableRect.top > wrapperRect.bottom - 10) {
    visible.value = false
    return
  }

  const wasVisible = visible.value
  const barWidth = barRef.value?.offsetWidth || Math.min(410, Math.max(0, wrapperRect.width - 24))
  const barHeight = barRef.value?.offsetHeight || 28
  const desiredTop = tableRect.top - wrapperRect.top - (barHeight + 6)
  topPx.value = Math.max(6, desiredTop)
  leftPx.value = Math.max(12, Math.min(tableRect.left - wrapperRect.left, Math.max(12, wrapperRect.width - barWidth - 12)))
  visible.value = true

  if (!wasVisible && remeasure) {
    nextTick(() => {
      if (!visible.value || activeTableEl !== tableEl || !tableEl.isConnected) return
      const liveRoot = getEditorRoot()
      if (liveRoot) {
        positionBar(liveRoot, tableEl, false)
      }
    })
  }
}

const syncPosition = (): void => {
  const root = getEditorRoot()
  if (props.readOnly || !props.editor || !root) {
    visible.value = false
    activeCell = null
    activeTableEl = null
    return
  }

  const found = findActiveTableCell()
  if (!found) {
    visible.value = false
    activeCell = null
    activeTableEl = null
    return
  }

  const { cell, tableEl } = found
  activeCell = cell
  activeTableEl = tableEl
  currentAlign.value = cell.align || 'none'
  rowCount.value = tableEl.rows.length
  colCount.value = tableEl.rows[0]?.cells.length ?? 0

  positionBar(root, tableEl)
}

const scheduleSync = (): void => {
  if (rafId !== null) return
  rafId = requestAnimationFrame(() => {
    rafId = null
    syncPosition()
  })
}

const scheduleRepositionOnly = (): void => {
  if (!visible.value || !activeTableEl || !activeTableEl.isConnected) return
  if (rafId !== null) return
  rafId = requestAnimationFrame(() => {
    rafId = null
    const root = getEditorRoot()
    if (!root || !activeTableEl || !activeTableEl.isConnected) {
      visible.value = false
      activeCell = null
      activeTableEl = null
      return
    }
    positionBar(root, activeTableEl)
  })
}

const isCellLive = (cell: TableCellLike | null): cell is TableCellLike =>
  !!cell && !!cell.outMostBlock && (!cell.domNode || cell.domNode.isConnected)

const alignColumn = (align: 'left' | 'center' | 'right'): void => {
  if (!isCellLive(activeCell)) return
  const colIdx = activeCell.row.offset(activeCell)
  if (colIdx < 0) return
  activeCell.table.alignColumn(colIdx, align)
  currentAlign.value = activeCell.align || 'none'
  scheduleSync()
}

const insertRow = (where: 'before' | 'after'): void => {
  if (!isCellLive(activeCell)) return
  const rowIdx = activeCell.table.firstChild.offset(activeCell.row)
  if (rowIdx < 0) return
  const target = where === 'before' ? rowIdx : rowIdx + 1
  const nextCursor = activeCell.table.insertRow(target)
  nextCursor?.setCursor(0, 0)
  scheduleSync()
}

const insertColumn = (where: 'left' | 'right'): void => {
  if (!isCellLive(activeCell)) return
  const colIdx = activeCell.row.offset(activeCell)
  if (colIdx < 0) return
  const target = where === 'left' ? colIdx : colIdx + 1
  const nextCursor = activeCell.table.insertColumn(target)
  nextCursor?.setCursor(0, 0)
  scheduleSync()
}

const removeRow = (): void => {
  if (!isCellLive(activeCell)) return
  const rowIdx = activeCell.table.firstChild.offset(activeCell.row)
  if (rowIdx < 0) return
  const nextCursor = activeCell.table.removeRow(rowIdx)
  if (nextCursor) {
    nextCursor.setCursor(0, 0)
  } else {
    props.editor?.focus()
  }
  if (!activeCell.outMostBlock) {
    visible.value = false
    activeCell = null
    activeTableEl = null
  }
  scheduleSync()
}

const removeColumn = (): void => {
  if (!isCellLive(activeCell)) return
  const colIdx = activeCell.row.offset(activeCell)
  if (colIdx < 0) return
  const nextCursor = activeCell.table.removeColumn(colIdx)
  if (nextCursor) {
    nextCursor.setCursor(0, 0)
  } else {
    props.editor?.focus()
  }
  if (!activeCell.outMostBlock) {
    visible.value = false
    activeCell = null
    activeTableEl = null
  }
  scheduleSync()
}

const removeTable = (): void => {
  if (!isCellLive(activeCell)) return
  const { table } = activeCell
  const outsideContent = table.nextContentInContext?.() ?? table.previousContentInContext?.() ?? null
  table.remove()
  visible.value = false
  activeCell = null
  activeTableEl = null
  if (outsideContent) {
    outsideContent.setCursor(0, 0)
  } else {
    props.editor?.focus()
  }
}

let detachContainer: (() => void) | null = null

const attachListeners = (): void => {
  detachContainer?.()
  const root = getEditorRoot()
  if (!root) return
  const wrapper = getWrapperEl(root)
  const onEvent = () => scheduleSync()
  const onScrollOrResize = () => scheduleRepositionOnly()
  root.addEventListener('mouseup', onEvent)
  root.addEventListener('keyup', onEvent)
  wrapper.addEventListener('scroll', onScrollOrResize, { passive: true, capture: true })
  window.addEventListener('resize', onScrollOrResize, { passive: true })
  document.addEventListener('selectionchange', onEvent)
  detachContainer = () => {
    root.removeEventListener('mouseup', onEvent)
    root.removeEventListener('keyup', onEvent)
    wrapper.removeEventListener('scroll', onScrollOrResize, true)
    window.removeEventListener('resize', onScrollOrResize)
    document.removeEventListener('selectionchange', onEvent)
  }
}

watch(() => [props.editor, props.container, props.readOnly], () => {
  attachListeners()
  scheduleSync()
}, { immediate: true })

onMounted(() => {
  attachListeners()
})

onBeforeUnmount(() => {
  if (rafId !== null) cancelAnimationFrame(rafId)
  detachContainer?.()
})
</script>

<style scoped>
.studio-table-bar {
  position: absolute;
  z-index: 40;
  box-sizing: border-box;
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px;
  max-width: calc(100% - 24px);
  min-height: 28px;
  padding: 2px 6px;
  background: var(--floatBgColor, #ffffff);
  border: 1px solid var(--floatBorderColor, #e1e4e8);
  border-radius: 7px;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.1), 0 1px 3px rgba(0, 0, 0, 0.05);
  color: var(--editorColor, #333333);
  font-size: 12px;
  user-select: none;
}

.table-dim-badge {
  padding: 0 5px;
  font-size: 11.5px;
  color: var(--editorColor50, #777777);
  font-variant-numeric: tabular-nums;
}

.bar-sep {
  width: 1px;
  height: 14px;
  margin: 0 3px;
  background: var(--editorColor10, #e7eaed);
}

.bar-btn {
  appearance: none;
  border: none;
  background: transparent;
  color: var(--editorColor60, #555555);
  height: 22px;
  min-width: 24px;
  padding: 0 5px;
  border-radius: 3px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  font-size: 11.5px;
  font-family: inherit;
  white-space: nowrap;
  transition: background-color 0.1s ease, color 0.1s ease;
}

.bar-btn:hover {
  background: var(--floatHoverColor, rgba(0, 0, 0, 0.06));
  color: var(--editorColor, #222222);
}

.bar-btn.active {
  background: var(--themeColor10, rgba(65, 131, 196, 0.12));
  color: var(--themeColor, #4183c4);
}

.bar-danger-btn:hover {
  color: var(--deleteColor, #d73a49);
  background: rgba(215, 58, 73, 0.08);
}
</style>
