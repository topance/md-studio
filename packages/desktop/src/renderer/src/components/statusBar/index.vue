<template>
  <footer class="studio-status-bar">
    <div class="status-left">
      <icon-tooltip
        :content="t('menu.view.toggleSidebar')"
        placement="top-start"
      >
        <button
          type="button"
          class="plain-button status-btn"
          :aria-label="t('menu.view.toggleSidebar')"
          @click="toggleSidebar"
        >
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <polyline
              v-if="showSideBar"
              points="10 3.5 5.5 8 10 12.5"
            />
            <polyline
              v-else
              points="6 3.5 10.5 8 6 12.5"
            />
          </svg>
        </button>
      </icon-tooltip>

      <icon-tooltip
        :content="t('menu.view.sourceCodeMode')"
        placement="top"
      >
        <button
          type="button"
          class="plain-button status-btn"
          :class="{ active: sourceCode }"
          :disabled="!hasCurrentFile || !!currentFile?.readOnly"
          :aria-label="t('menu.view.sourceCodeMode')"
          @click="toggleSourceCode"
        >
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            stroke-width="1.45"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <polyline points="5.2 4.5 1.8 8 5.2 11.5" />
            <polyline points="10.8 4.5 14.2 8 10.8 11.5" />
            <line
              x1="9.2"
              y1="3.5"
              x2="6.8"
              y2="12.5"
            />
          </svg>
        </button>
      </icon-tooltip>
    </div>

    <div class="status-right">
      <span
        v-if="hasCurrentFile && sourceCode && sourceCursorLabel"
        class="status-meta-pill"
      >
        {{ sourceCursorLabel }}
      </span>
      <document-statistics
        v-if="hasCurrentFile && wordCount"
        :pathname="currentFile?.pathname"
        :word-count="wordCount"
        :selection-word-count="selectionWordCount"
        :is-saved="currentFile?.isSaved"
        :read-only="!!currentFile?.readOnly"
        :mode-changing="!!currentFile?.modeChanging"
        placement="top-end"
        @toggle-reading="setReadingMode"
      />
    </div>
  </footer>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useI18n } from 'vue-i18n'
import { useLayoutStore } from '@/store/layout'
import { usePreferencesStore } from '@/store/preferences'
import { useEditorStore } from '@/store/editor'
import IconTooltip from '@/components/iconTooltip/index.vue'
import DocumentStatistics from '@/components/titleBar/documentStatistics.vue'

const { t } = useI18n()
const layoutStore = useLayoutStore()
const preferencesStore = usePreferencesStore()
const editorStore = useEditorStore()

const { showSideBar } = storeToRefs(layoutStore)
const { sourceCode } = storeToRefs(preferencesStore)
const { currentFile, selectionWordCount } = storeToRefs(editorStore)

const hasCurrentFile = computed(() => currentFile.value?.markdown !== undefined)
const wordCount = computed(() => currentFile.value?.wordCount)

const sourceCursorLabel = computed(() => {
  const cursor = currentFile.value?.cursor as { anchor?: { line?: number; ch?: number } } | undefined
  const anchor = cursor?.anchor
  if (anchor && typeof anchor.line === 'number' && typeof anchor.ch === 'number') {
    return `Ln ${anchor.line + 1}, Col ${anchor.ch + 1}`
  }
  return ''
})

const setReadingMode = (readOnly: boolean): void => {
  if (currentFile.value) void editorStore.SET_READ_ONLY(currentFile.value.id, readOnly)
}

const toggleSidebar = (): void => {
  layoutStore.TOGGLE_LAYOUT_ENTRY('showSideBar')
  layoutStore.DISPATCH_LAYOUT_MENU_ITEMS()
}

const toggleSourceCode = (): void => {
  if (!hasCurrentFile.value || currentFile.value?.readOnly) return
  preferencesStore.TOGGLE_VIEW_MODE('sourceCode')
  preferencesStore.DISPATCH_EDITOR_VIEW_STATE({ sourceCode: preferencesStore.sourceCode })
}
</script>

<style scoped>
/* Seamless Typora footer: blends directly into the editor canvas without any dividing line */
.studio-status-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
  height: 28px;
  padding: 0 10px 2px 6px;
  background: var(--editorBgColor);
  border-top: none;
  color: var(--editorColor40);
  font-size: 12px;
  user-select: none;
  box-sizing: border-box;
  z-index: 10;
}

.status-left,
.status-right {
  display: flex;
  align-items: center;
  gap: 2px;
}

.status-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 22px;
  border-radius: 3px;
  color: var(--editorColor40);
  transition: color 0.14s ease, background-color 0.14s ease;
}

.status-btn:hover:not(:disabled) {
  background: var(--sideBarItemHoverBgColor);
  color: var(--editorColor80);
}

.status-btn.active {
  color: var(--editorColor80);
  background: var(--sideBarItemHoverBgColor);
}

.status-btn:disabled {
  opacity: 0.3;
  cursor: default;
}

.status-btn svg {
  width: 13px;
  height: 13px;
}

.status-meta-pill {
  padding: 0 8px;
  font-size: 11.5px;
  color: var(--editorColor40);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.status-right :deep(.document-statistics-trigger) {
  height: 22px;
  line-height: 22px;
  margin-right: 0;
  padding: 0 6px;
  font-size: 11.5px;
  color: var(--editorColor40);
  border-radius: 3px;
}

.status-right :deep(.document-statistics-trigger:hover) {
  color: var(--editorColor80);
  background: var(--sideBarItemHoverBgColor);
}
</style>
