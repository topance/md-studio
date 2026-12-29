<template>
  <div class="tp-page">
    <h4 class="tp-title">
      {{ t('preferences.categories.files') }}
    </h4>

    <!-- 启动选项 -->
    <div class="tp-row">
      <div class="tp-left">
        <span class="tp-label">启动选项</span>
      </div>
      <div class="tp-right">
        <select
          id="setting-startUpAction"
          class="tp-select"
          :value="startUpAction"
          @change="onStartupChange(($event.target as HTMLSelectElement).value)"
        >
          <option value="blank">
            打开新文件
          </option>
          <option value="restoreAll">
            重新打开上次关闭时的文件和目录（全部窗口）
          </option>
          <option value="restoreLastWindow">
            重新打开上次关闭时的文件和目录（最近窗口）
          </option>
          <option value="openLastFolder">
            打开上次使用的目录
          </option>
          <option value="folder">
            打开指定目录
          </option>
        </select>

        <div
          v-if="startUpAction === 'folder'"
          class="tp-inline"
        >
          <input
            id="setting-defaultDirectoryToOpen"
            type="text"
            class="tp-input"
            :value="defaultDirectoryToOpen"
            readonly
            placeholder="请选择默认打开的目录"
          >
          <button
            type="button"
            class="tp-btn"
            @click="chooseStartupDir"
          >
            选择目录…
          </button>
        </div>
      </div>
    </div>

    <!-- 大纲 & 侧边栏 -->
    <div class="tp-row">
      <div class="tp-left">
        <span class="tp-label">大纲 &amp; 侧边栏</span>
      </div>
      <div class="tp-right">
        <div class="tp-inline-between">
          <label
            id="setting-wordWrapInToc"
            class="tp-check"
          >
            <input
              type="checkbox"
              :checked="wordWrapInToc"
              @change="setPref('wordWrapInToc', ($event.target as HTMLInputElement).checked)"
            >
            <span>允许侧边栏大纲标题自动换行</span>
          </label>
          <span
            class="tp-help"
            title="长标题在大纲视图中自动折行显示"
          >?</span>
        </div>

        <label
          id="setting-autoRevealInSidebar"
          class="tp-check"
        >
          <input
            type="checkbox"
            :checked="autoRevealInSidebar"
            @change="setPref('autoRevealInSidebar', ($event.target as HTMLInputElement).checked)"
          >
          <span>在侧边栏文件树中自动定位当前文件</span>
        </label>

        <label
          id="setting-openedFilesInSidebar"
          class="tp-check"
        >
          <input
            type="checkbox"
            :checked="openedFilesInSidebar"
            @change="setPref('openedFilesInSidebar', ($event.target as HTMLInputElement).checked)"
          >
          <span>在侧边栏显示已打开文件列表</span>
        </label>

        <div class="tp-kv-row">
          <span class="tp-kv-label">大纲视图位置</span>
          <select
            id="setting-tocPosition"
            class="tp-select"
            :value="tocPosition"
            @change="setPref('tocPosition', ($event.target as HTMLSelectElement).value)"
          >
            <option value="left">
              左侧（与文件树合并，Typora 风格）
            </option>
            <option value="right">
              右侧独立面板
            </option>
          </select>
        </div>

        <div class="tp-kv-row">
          <span class="tp-kv-label">文件排序方式</span>
          <div class="tp-inline">
            <select
              id="setting-fileSortBy"
              class="tp-select tp-select-sm"
              :value="fileSortBy"
              @change="setPref('fileSortBy', ($event.target as HTMLSelectElement).value)"
            >
              <option value="title">
                按名称
              </option>
              <option value="modified">
                按修改时间
              </option>
              <option value="created">
                按创建时间
              </option>
            </select>
            <select
              id="setting-fileSortOrder"
              class="tp-select tp-select-sm"
              :value="fileSortOrder"
              @change="setPref('fileSortOrder', ($event.target as HTMLSelectElement).value)"
            >
              <option value="asc">
                升序
              </option>
              <option value="desc">
                降序
              </option>
            </select>
          </div>
        </div>
      </div>
    </div>

    <!-- 保存 & 恢复 -->
    <div class="tp-row">
      <div class="tp-left">
        <span class="tp-label">保存 &amp; 恢复</span>
      </div>
      <div class="tp-right">
        <label
          id="setting-autoSave"
          class="tp-check"
        >
          <input
            type="checkbox"
            :checked="autoSave"
            @change="setPref('autoSave', ($event.target as HTMLInputElement).checked)"
          >
          <span>自动保存</span>
        </label>

        <div
          v-if="autoSave"
          id="setting-autoSaveDelay"
          class="tp-inline"
        >
          <span class="tp-note">自动保存延迟</span>
          <input
            type="number"
            class="tp-input tp-input-sm"
            :value="autoSaveDelay"
            min="1000"
            max="10000"
            step="500"
            @change="setPref('autoSaveDelay', Math.min(10000, Math.max(1000, Number(($event.target as HTMLInputElement).value) || 5000)))"
          >
          <span class="tp-note">毫秒</span>
        </div>

        <label
          id="setting-restoreLayoutState"
          class="tp-check"
        >
          <input
            type="checkbox"
            :checked="restoreLayoutState"
            @change="updateRecovery({ restoreLayoutState: ($event.target as HTMLInputElement).checked })"
          >
          <span>重新启动时恢复窗口布局</span>
        </label>

        <label
          id="setting-restoreEditors"
          class="tp-check"
        >
          <input
            type="checkbox"
            :checked="restoreEditors"
            @change="updateRecovery({ restoreEditors: ($event.target as HTMLInputElement).checked })"
          >
          <span>重新启动时恢复已打开的文件</span>
        </label>

        <label
          id="setting-restoreViewState"
          class="tp-check"
        >
          <input
            type="checkbox"
            :checked="restoreViewState"
            @change="updateRecovery({ restoreViewState: ($event.target as HTMLInputElement).checked })"
          >
          <span>恢复文件时回到上次阅读位置与选区</span>
        </label>
      </div>
    </div>

    <!-- 最近使用的目录 -->
    <div class="tp-row">
      <div class="tp-left">
        <span class="tp-label">最近使用的目录</span>
      </div>
      <div class="tp-right">
        <div class="tp-inline-between">
          <button
            type="button"
            class="tp-btn"
            @click="clearRecent"
          >
            {{ clearedNotice ? '已清除历史记录' : '清除历史文件记录' }}
          </button>
          <span
            class="tp-help"
            title="清空「文件 → 打开最近」中的历史文件与目录列表"
          >?</span>
        </div>
      </div>
    </div>

    <!-- 打开文件/文件夹行为 -->
    <div class="tp-row">
      <div class="tp-left">
        <span class="tp-label">打开文件 / 文件夹时</span>
      </div>
      <div class="tp-right">
        <label
          id="setting-openFilesInNewWindow"
          class="tp-check"
        >
          <input
            type="checkbox"
            :checked="openFilesInNewWindow"
            @change="setPref('openFilesInNewWindow', ($event.target as HTMLInputElement).checked)"
          >
          <span>在新窗口中打开文件</span>
        </label>

        <label
          id="setting-openFolderInNewWindow"
          class="tp-check"
        >
          <input
            type="checkbox"
            :checked="openFolderInNewWindow"
            @change="setPref('openFolderInNewWindow', ($event.target as HTMLInputElement).checked)"
          >
          <span>在新窗口中打开文件夹</span>
        </label>
      </div>
    </div>

    <!-- 文件编码 -->
    <div class="tp-row">
      <div class="tp-left">
        <span class="tp-label">文件编码与换行</span>
      </div>
      <div class="tp-right">
        <div class="tp-kv-row">
          <span class="tp-kv-label">默认文件编码</span>
          <select
            id="setting-defaultEncoding"
            class="tp-select"
            :value="defaultEncoding"
            @change="setPref('defaultEncoding', ($event.target as HTMLSelectElement).value)"
          >
            <option
              v-for="opt in defaultEncodingOptions"
              :key="opt.value"
              :value="opt.value"
            >
              {{ opt.label }}
            </option>
          </select>
        </div>

        <label
          id="setting-autoGuessEncoding"
          class="tp-check"
        >
          <input
            type="checkbox"
            :checked="autoGuessEncoding"
            @change="setPref('autoGuessEncoding', ($event.target as HTMLInputElement).checked)"
          >
          <span>自动检测文件编码</span>
        </label>

        <div class="tp-kv-row">
          <span class="tp-kv-label">尾随换行符</span>
          <select
            id="setting-trimTrailingNewline"
            class="tp-select"
            :value="trimTrailingNewline"
            @change="setPref('trimTrailingNewline', Number(($event.target as HTMLSelectElement).value))"
          >
            <option :value="0">
              去除全部末尾空行
            </option>
            <option :value="1">
              确保保留一个末尾换行
            </option>
            <option :value="2">
              保留原样
            </option>
            <option :value="3">
              不做处理
            </option>
          </select>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useI18n } from 'vue-i18n'
import { usePreferencesStore, type PreferencesState } from '@/store/preferences'
import { getDefaultEncodingOptions } from '../editor/config'
import type { RecoveryPreferences } from '@shared/types/preferences'

const defaultEncodingOptions = getDefaultEncodingOptions()

const { t } = useI18n()
const store = usePreferencesStore()
const {
  startUpAction,
  defaultDirectoryToOpen,
  wordWrapInToc,
  autoRevealInSidebar,
  openedFilesInSidebar,
  tocPosition,
  fileSortBy,
  fileSortOrder,
  autoSave,
  autoSaveDelay,
  restoreLayoutState,
  openFilesInNewWindow,
  openFolderInNewWindow,
  defaultEncoding,
  autoGuessEncoding,
  trimTrailingNewline
} = storeToRefs(store)

const restoreEditors = ref(true)
const restoreViewState = ref(true)
const clearedNotice = ref(false)
let clearNoticeTimer: ReturnType<typeof setTimeout> | null = null

const setPref = (type: keyof PreferencesState, value: unknown): void => {
  store.SET_SINGLE_PREFERENCE({ type, value })
}

const updateRecovery = async (patch: Partial<RecoveryPreferences>): Promise<void> => {
  const result = await window.electron.ipcRenderer.invoke('mt::preferences::update', patch)
  if (result.status === 'persisted') {
    store.SET_USER_PREFERENCE({ ...result.preferences })
    restoreEditors.value = result.preferences.restoreEditors
    restoreViewState.value = result.preferences.restoreViewState
  }
}

const onStartupChange = async (value: string): Promise<void> => {
  await updateRecovery({ startUpAction: value as RecoveryPreferences['startUpAction'] })
}

const chooseStartupDir = async (): Promise<void> => {
  const picked = await window.electron.ipcRenderer.invoke('mt::preferences::choose-directory')
  if (picked) {
    await updateRecovery({ defaultDirectoryToOpen: picked, startUpAction: 'folder' })
  }
}

const clearRecent = (): void => {
  window.electron.ipcRenderer.send('menu-clear-recently-used')
  clearedNotice.value = true
  if (clearNoticeTimer) clearTimeout(clearNoticeTimer)
  clearNoticeTimer = setTimeout(() => {
    clearNoticeTimer = null
    clearedNotice.value = false
  }, 1800)
}

onMounted(async () => {
  try {
    const prefs = await window.electron.ipcRenderer.invoke('mt::preferences::get')
    store.SET_USER_PREFERENCE({ ...prefs })
    restoreEditors.value = prefs.restoreEditors
    restoreViewState.value = prefs.restoreViewState
  } catch {
    // Keep defaults if preferences query fails transiently
  }
})

onBeforeUnmount(() => {
  if (clearNoticeTimer) {
    clearTimeout(clearNoticeTimer)
    clearNoticeTimer = null
  }
})
</script>
