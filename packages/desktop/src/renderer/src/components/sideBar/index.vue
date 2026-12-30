<template>
  <div
    v-show="showSideBar"
    class="side-bar"
    :class="{ 'has-top-offset': needsTitleBarOffset }"
    :style="{ width: `${finalSideBarWidth}px` }"
  >
    <div
      v-if="rightColumn !== 'search'"
      class="sidebar-header studio-sidebar-tabs"
    >
      <button
        type="button"
        class="plain-button sidebar-tab-btn"
        :class="{ active: sidebarTab === 'files' }"
        @click="selectTab('files')"
      >
        {{ t('sideBar.icons.files') }}
      </button>
      <button
        type="button"
        class="plain-button sidebar-tab-btn"
        :class="{ active: sidebarTab === 'outline' }"
        @click="selectTab('outline')"
      >
        {{ t('sideBar.toc.title') }}
      </button>
    </div>

    <div class="sidebar-content">
      <tree
        v-if="rightColumn === 'files' && sidebarTab === 'files'"
        :tabs="tabs"
      />
      <div
        v-else-if="rightColumn === 'files' && sidebarTab === 'outline'"
        class="sidebar-outline-pane"
      >
        <toc
          ref="tocRef"
          :visible="showSideBar && sidebarTab === 'outline'"
        />
      </div>
      <side-bar-search
        v-else-if="rightColumn === 'search'"
        @back="returnToFiles"
      />
    </div>

    <div class="sidebar-hover-tools">
      <button
        type="button"
        class="plain-button hover-tool-btn"
        :title="t('sideBar.icons.search')"
        :aria-label="t('sideBar.icons.search')"
        @click="openSearch"
      >
        <Search aria-hidden="true" />
      </button>
      <button
        type="button"
        class="plain-button hover-tool-btn"
        :title="t('sideBar.icons.settings')"
        :aria-label="t('sideBar.icons.settings')"
        @click="projectStore.OPEN_SETTING_WINDOW()"
      >
        <Setting aria-hidden="true" />
      </button>
    </div>

    <div
      ref="dragBar"
      class="drag-bar"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { useLayoutStore } from '@/store/layout'
import { useProjectStore } from '@/store/project'
import { useEditorStore } from '@/store/editor'
import { usePreferencesStore } from '@/store/preferences'
import { isMac } from '@/util'
import { Search, Setting } from '@element-plus/icons-vue'
import { useI18n } from 'vue-i18n'
import Tree from './tree.vue'
import Toc from './toc.vue'
import SideBarSearch from './search.vue'
import { storeToRefs } from 'pinia'

const { t } = useI18n()
const tocRef = ref<InstanceType<typeof Toc> | null>(null)
const layoutStore = useLayoutStore()
const projectStore = useProjectStore()
const editorStore = useEditorStore()
const preferencesStore = usePreferencesStore()

const dragBar = ref<HTMLDivElement | null>(null)
const sideBarViewWidth = ref(260)

const { rightColumn, showSideBar, sideBarWidth, sidebarTab } = storeToRefs(layoutStore)
const { titleBarStyle } = storeToRefs(preferencesStore)
const { tabs } = storeToRefs(editorStore)

const needsTitleBarOffset = computed(() => {
  return titleBarStyle.value !== 'native' || isMac
})

watch(sideBarWidth, (width) => {
  sideBarViewWidth.value = Number(width)
})

const finalSideBarWidth = computed<number>(() => {
  if (!showSideBar.value) return 0
  return Math.min(layoutStore.sideBarMaximumWidth, Math.max(200, sideBarViewWidth.value))
})

let stopDragging: (() => void) | undefined

onUnmounted(() => stopDragging?.())

onMounted(() => {
  nextTick(() => {
    const dragBarEl = dragBar.value
    if (!dragBarEl) return
    let startX = 0
    let currentSideBarWidth = +sideBarWidth.value
    let startWidth = currentSideBarWidth

    sideBarViewWidth.value = currentSideBarWidth

    const mouseUpHandler = (): void => {
      document.removeEventListener('mousemove', mouseMoveHandler, false)
      document.removeEventListener('mouseup', mouseUpHandler, false)
      const clampedWidth = Math.min(layoutStore.sideBarMaximumWidth, Math.max(200, currentSideBarWidth))
      currentSideBarWidth = clampedWidth
      sideBarViewWidth.value = clampedWidth
      layoutStore.SET_SIDE_BAR_WIDTH(clampedWidth)
    }

    const mouseMoveHandler = (event: MouseEvent): void => {
      const offset = event.clientX - startX
      currentSideBarWidth = startWidth + offset
      sideBarViewWidth.value = currentSideBarWidth
    }

    const mouseDownHandler = (event: MouseEvent): void => {
      startX = event.clientX
      startWidth = finalSideBarWidth.value
      currentSideBarWidth = startWidth
      document.addEventListener('mousemove', mouseMoveHandler, false)
      document.addEventListener('mouseup', mouseUpHandler, false)
    }

    dragBarEl.addEventListener('mousedown', mouseDownHandler, false)
    stopDragging = () => {
      dragBarEl.removeEventListener('mousedown', mouseDownHandler, false)
      document.removeEventListener('mousemove', mouseMoveHandler, false)
      document.removeEventListener('mouseup', mouseUpHandler, false)
    }
  })
})

const selectTab = (tab: 'files' | 'outline'): void => {
  layoutStore.SET_SIDEBAR_TAB(tab)
}

const openSearch = (): void => {
  layoutStore.SET_LAYOUT({ rightColumn: 'search' })
}

const returnToFiles = (): void => {
  layoutStore.SET_LAYOUT({ rightColumn: 'files' })
}
</script>

<style scoped>
.side-bar {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  width: 260px;
  height: 100%;
  min-width: 200px;
  padding-top: 0;
  box-sizing: border-box;
  position: relative;
  color: var(--sideBarColor);
  user-select: none;
  background: var(--sideBarBgColor);
  border-right: 1px solid var(--editorColor10);
}

.side-bar.has-top-offset {
  padding-top: 32px;
}

/* Typora iconic centered two-column "文件 | 大纲" header with dark charcoal indicator */
.studio-sidebar-tabs {
  display: flex;
  align-items: stretch;
  flex-shrink: 0;
  height: 44px;
  padding: 6px 14px 0;
  gap: 8px;
  -webkit-app-region: no-drag;
}

.sidebar-tab-btn {
  position: relative;
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 500;
  color: var(--sideBarTextColor);
  transition: color 0.14s ease;
}

.sidebar-tab-btn:hover {
  color: var(--sideBarTitleColor);
}

.sidebar-tab-btn.active {
  color: var(--sideBarTitleColor);
  font-weight: 600;
}

.sidebar-tab-btn.active::after {
  content: '';
  position: absolute;
  left: 18%;
  right: 18%;
  bottom: 0;
  height: 2px;
  background: var(--sideBarTitleColor);
  border-radius: 999px;
}

.sidebar-content {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding-top: 8px;
}

.sidebar-outline-pane {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 4px 10px 12px;
  overflow: hidden;
}

.sidebar-hover-tools {
  position: absolute;
  left: 8px;
  bottom: 4px;
  display: flex;
  align-items: center;
  gap: 4px;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.16s ease;
}

.side-bar:hover .sidebar-hover-tools,
.sidebar-hover-tools:focus-within {
  opacity: 0.72;
  pointer-events: auto;
}

.hover-tool-btn {
  width: 24px;
  height: 24px;
  border-radius: 5px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--sideBarTextColor);
}

.hover-tool-btn:hover {
  background: var(--sideBarItemHoverBgColor);
  color: var(--sideBarTitleColor);
}

.hover-tool-btn svg {
  width: 13px;
  height: 13px;
}

.drag-bar {
  position: absolute;
  top: 0;
  right: -2px;
  bottom: 0;
  width: 5px;
  cursor: col-resize;
  z-index: 20;
}

.drag-bar:hover {
  background: rgba(0, 0, 0, 0.08);
}
</style>
