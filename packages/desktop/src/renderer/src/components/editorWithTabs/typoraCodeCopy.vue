<template>
  <button
    v-if="visible"
    type="button"
    class="typora-code-copy-btn"
    :class="{ copied }"
    :style="btnStyle"
    :title="copied ? '已复制代码' : '复制代码'"
    @mousedown.prevent
    @click="copyCode"
  >
    <span v-if="copied">✓ 已复制</span>
    <span v-else>复制</span>
  </button>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { Muya } from '@muyajs/core'
import bus from '@/bus'

const props = defineProps<{
  editor: Muya | null
  container: HTMLElement | null
}>()

const getEditorRoot = (): HTMLElement | null => {
  const muyaDom = (props.editor as unknown as { domNode?: HTMLElement } | null)?.domNode
  return muyaDom ?? props.container ?? null
}

const getWrapperEl = (root: HTMLElement): HTMLElement =>
  (root.closest('.editor-wrapper') as HTMLElement | null) ?? root.parentElement ?? root

const visible = ref(false)
const copied = ref(false)
const topPx = ref(0)
const rightPx = ref(0)

let currentCodeBlock: HTMLElement | null = null
let hideTimer: ReturnType<typeof setTimeout> | null = null
let copiedTimer: ReturnType<typeof setTimeout> | null = null
let rafId: number | null = null

const btnStyle = computed(() => ({
  top: `${topPx.value}px`,
  right: `${rightPx.value}px`
}))

const resetState = (): void => {
  if (hideTimer) {
    clearTimeout(hideTimer)
    hideTimer = null
  }
  if (rafId !== null) {
    cancelAnimationFrame(rafId)
    rafId = null
  }
  visible.value = false
  copied.value = false
  currentCodeBlock = null
}

const positionForBlock = (blockEl: HTMLElement): void => {
  const root = getEditorRoot()
  if (!root || !blockEl.isConnected || !root.contains(blockEl)) {
    visible.value = false
    currentCodeBlock = null
    return
  }
  const cRect = getWrapperEl(root).getBoundingClientRect()
  const bRect = blockEl.getBoundingClientRect()
  if (bRect.bottom < cRect.top + 28 || bRect.top > cRect.bottom - 20) {
    visible.value = false
    return
  }
  topPx.value = Math.max(6, bRect.top - cRect.top + 8)
  rightPx.value = Math.max(10, cRect.right - bRect.right + 10)
  visible.value = true
}

const scheduleReposition = (): void => {
  if (!currentCodeBlock || !currentCodeBlock.isConnected) {
    if (visible.value) resetState()
    return
  }
  if (rafId !== null) return
  rafId = requestAnimationFrame(() => {
    rafId = null
    if (currentCodeBlock) {
      positionForBlock(currentCodeBlock)
    }
  })
}

const extractCodeText = (blockEl: HTMLElement): string => {
  const codeContent =
    blockEl.querySelector('.mu-codeblock-content') ??
    blockEl.querySelector('.mu-code-content') ??
    blockEl.querySelector('code')
  if (!codeContent) return ''
  return (codeContent.textContent ?? '').replace(/\u200B/g, '')
}

const copyCode = async (): Promise<void> => {
  if (!currentCodeBlock || !currentCodeBlock.isConnected) {
    resetState()
    return
  }
  const text = extractCodeText(currentCodeBlock)
  try {
    await window.electron.ipcRenderer.invoke('mt::clipboard::write-text', text)
    copied.value = true
    if (copiedTimer) clearTimeout(copiedTimer)
    copiedTimer = setTimeout(() => {
      copied.value = false
    }, 1500)
  } catch {
    // Ignore clipboard write failure
  }
}

let detach: (() => void) | null = null

const bind = (): void => {
  detach?.()
  resetState()
  const root = getEditorRoot()
  if (!root) return
  const wrapper = getWrapperEl(root)

  const onMouseMove = (event: MouseEvent): void => {
    const target = event.target as HTMLElement | null
    if (target?.closest('.typora-code-copy-btn')) {
      if (hideTimer) {
        clearTimeout(hideTimer)
        hideTimer = null
      }
      return
    }
    const block = target?.closest('.mu-code-block') as HTMLElement | null
    if (block && root.contains(block)) {
      if (hideTimer) {
        clearTimeout(hideTimer)
        hideTimer = null
      }
      if (currentCodeBlock === block && visible.value) {
        // Already positioned for this exact code block — skip layout-thrashing measurements.
        return
      }
      if (currentCodeBlock !== block) {
        currentCodeBlock = block
        copied.value = false
      }
      scheduleReposition()
    } else if (visible.value && !hideTimer) {
      hideTimer = setTimeout(() => {
        hideTimer = null
        visible.value = false
        currentCodeBlock = null
      }, 180)
    }
  }

  const onMouseLeave = (): void => {
    if (!visible.value) return
    if (hideTimer) clearTimeout(hideTimer)
    hideTimer = setTimeout(() => {
      hideTimer = null
      visible.value = false
      currentCodeBlock = null
    }, 180)
  }

  const onScrollOrResize = (): void => {
    if (visible.value && currentCodeBlock) {
      scheduleReposition()
    }
  }

  wrapper.addEventListener('mousemove', onMouseMove, { passive: true })
  wrapper.addEventListener('mouseleave', onMouseLeave, { passive: true })
  wrapper.addEventListener('scroll', onScrollOrResize, { passive: true, capture: true })
  window.addEventListener('resize', onScrollOrResize, { passive: true })
  detach = () => {
    wrapper.removeEventListener('mousemove', onMouseMove)
    wrapper.removeEventListener('mouseleave', onMouseLeave)
    wrapper.removeEventListener('scroll', onScrollOrResize, true)
    window.removeEventListener('resize', onScrollOrResize)
  }
}

watch(() => [props.editor, props.container], () => bind(), { immediate: true })
onMounted(() => {
  bind()
  bus.on('file-changed', resetState)
  bus.on('file-loaded', resetState)
})
onBeforeUnmount(() => {
  bus.off('file-changed', resetState)
  bus.off('file-loaded', resetState)
  resetState()
  if (copiedTimer) clearTimeout(copiedTimer)
  detach?.()
})
</script>

<style scoped>
.typora-code-copy-btn {
  position: absolute;
  z-index: 35;
  appearance: none;
  border: 1px solid var(--floatBorderColor, #dfe2e5);
  background: var(--floatBgColor, rgba(255, 255, 255, 0.92));
  color: var(--editorColor60, #666666);
  font-family: inherit;
  font-size: 11.5px;
  line-height: 1;
  height: 24px;
  padding: 0 9px;
  border-radius: 4px;
  cursor: pointer;
  user-select: none;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
  transition: color 0.12s ease, border-color 0.12s ease, background-color 0.12s ease;
}

.typora-code-copy-btn:hover {
  color: var(--editorColor, #222222);
  border-color: var(--editorColor30, #b8bec5);
}

.typora-code-copy-btn.copied {
  color: var(--themeColor, #4183c4);
  border-color: var(--themeColor40, rgba(65, 131, 196, 0.45));
}
</style>
