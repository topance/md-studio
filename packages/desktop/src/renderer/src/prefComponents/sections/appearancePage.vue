<template>
  <div class="tp-page">
    <h4 class="tp-title">
      {{ t('preferences.categories.appearance') }}
    </h4>

    <!-- 窗口样式 -->
    <div
      v-if="!isMac"
      class="tp-row"
    >
      <div class="tp-left">
        <div class="tp-left-head">
          <span class="tp-label">窗口样式</span>
          <span class="tp-label-note">（重启后生效）</span>
        </div>
      </div>
      <div class="tp-right">
        <div
          id="setting-titleBarStyle"
          class="tp-radio-group"
        >
          <label class="tp-radio">
            <input
              type="radio"
              name="titleBarStyle"
              value="native"
              :checked="titleBarStyle === 'native'"
              @change="setPref('titleBarStyle', 'native')"
            >
            <span>经典</span>
          </label>
          <label class="tp-radio">
            <input
              type="radio"
              name="titleBarStyle"
              value="custom"
              :checked="titleBarStyle === 'custom'"
              @change="setPref('titleBarStyle', 'custom')"
            >
            <span>一体化</span>
          </label>
        </div>
      </div>
    </div>

    <!-- 字体大小 -->
    <div class="tp-row">
      <div class="tp-left">
        <span class="tp-label">字体大小</span>
      </div>
      <div class="tp-right">
        <div class="tp-radio-group">
          <label class="tp-radio">
            <input
              type="radio"
              name="fontSizeMode"
              :checked="fontSize === 15"
              @change="setPref('fontSize', 15)"
            >
            <span>自动（推荐）</span>
          </label>
          <label class="tp-radio">
            <input
              type="radio"
              name="fontSizeMode"
              :checked="fontSize !== 15"
              @change="fontSize === 15 && setPref('fontSize', 18)"
            >
            <span>自定义</span>
          </label>
        </div>

        <div class="tp-inline">
          <span class="tp-note">正文</span>
          <input
            id="setting-fontSize"
            type="number"
            class="tp-input tp-input-sm"
            :value="fontSize"
            min="12"
            max="32"
            @change="setPref('fontSize', Math.min(32, Math.max(12, Number(($event.target as HTMLInputElement).value) || 15)))"
          >
          <span class="tp-note">px &nbsp;&nbsp; 代码</span>
          <input
            id="setting-codeFontSize"
            type="number"
            class="tp-input tp-input-sm"
            :value="codeFontSize"
            min="12"
            max="28"
            @change="setPref('codeFontSize', Math.min(28, Math.max(12, Number(($event.target as HTMLInputElement).value) || 14)))"
          >
          <span class="tp-note">px &nbsp;&nbsp; 行高</span>
          <input
            id="setting-lineHeight"
            type="number"
            class="tp-input tp-input-sm"
            :value="lineHeight"
            min="1.2"
            max="2.0"
            step="0.1"
            @change="setPref('lineHeight', Math.min(2.0, Math.max(1.2, Number(($event.target as HTMLInputElement).value) || 1.6)))"
          >
        </div>

        <div class="tp-kv-row">
          <span class="tp-kv-label">写作区最大宽度</span>
          <input
            id="setting-editorLineWidth"
            type="text"
            class="tp-input"
            :value="editorLineWidth"
            placeholder="860px / 80ch / 75%"
            @change="onLineWidthChange($event.target as HTMLInputElement)"
          >
        </div>
      </div>
    </div>

    <!-- 缩放 -->
    <div class="tp-row">
      <div class="tp-left">
        <span class="tp-label">缩放</span>
      </div>
      <div class="tp-right">
        <div class="tp-inline">
          <select
            id="setting-zoom"
            class="tp-select tp-select-sm"
            style="min-width: 190px;"
            :value="zoom"
            @change="setPref('zoom', Number(($event.target as HTMLSelectElement).value))"
          >
            <option
              v-for="opt in zoomOptions"
              :key="opt.value"
              :value="opt.value"
            >
              {{ opt.label }}
            </option>
          </select>
          <button
            type="button"
            class="tp-btn"
            @click="setPref('zoom', 1.0)"
          >
            重置
          </button>
        </div>
      </div>
    </div>

    <!-- 滚动与视觉 -->
    <div class="tp-row">
      <div class="tp-left">
        <span class="tp-label">滚动条</span>
      </div>
      <div class="tp-right">
        <label
          id="setting-hideScrollbar"
          class="tp-check"
        >
          <input
            type="checkbox"
            :checked="hideScrollbar"
            @change="setPref('hideScrollbar', ($event.target as HTMLInputElement).checked)"
          >
          <span>隐藏滚动条</span>
        </label>

        <label
          id="setting-smoothScrolling"
          class="tp-check"
        >
          <input
            type="checkbox"
            :checked="smoothScrolling"
            @change="setPref('smoothScrolling', ($event.target as HTMLInputElement).checked)"
          >
          <span>启用平滑滚动（重启后生效）</span>
        </label>
      </div>
    </div>

    <!-- 主题 -->
    <div class="tp-row">
      <div class="tp-left">
        <span class="tp-label">主题</span>
      </div>
      <div class="tp-right">
        <div class="tp-kv-row">
          <span class="tp-kv-label">主题</span>
          <select
            id="setting-theme"
            class="tp-select"
            :value="theme"
            :disabled="followSystemTheme"
            @change="setPref('theme', ($event.target as HTMLSelectElement).value)"
          >
            <optgroup label="经典主题">
              <option
                v-for="item in typoraClassicThemes"
                :key="item.name"
                :value="item.name"
              >
                {{ themeLabel(item.name) }}
              </option>
            </optgroup>
            <optgroup label="更多主题">
              <option
                v-for="item in extraThemes"
                :key="item.name"
                :value="item.name"
              >
                {{ themeLabel(item.name) }}
              </option>
            </optgroup>
          </select>
        </div>

        <div class="tp-inline-between">
          <label
            id="setting-followSystemTheme"
            class="tp-check"
          >
            <input
              type="checkbox"
              :checked="followSystemTheme"
              @change="setPref('followSystemTheme', ($event.target as HTMLInputElement).checked)"
            >
            <span>在深色模式下使用独立的主题</span>
          </label>
          <span
            class="tp-help"
            title="跟随 Windows 深色/浅色模式自动切换下方指定的浅色与深色主题"
          >?</span>
        </div>

        <template v-if="followSystemTheme">
          <div class="tp-kv-row">
            <span class="tp-kv-label">浅色模式主题</span>
            <select
              id="setting-lightModeTheme"
              class="tp-select"
              :value="lightModeTheme"
              @change="setPref('lightModeTheme', ($event.target as HTMLSelectElement).value)"
            >
              <option
                v-for="item in lightThemes"
                :key="item.name"
                :value="item.name"
              >
                {{ themeLabel(item.name) }}
              </option>
            </select>
          </div>

          <div class="tp-kv-row">
            <span class="tp-kv-label">深色模式主题</span>
            <select
              id="setting-darkModeTheme"
              class="tp-select"
              :value="darkModeTheme"
              @change="setPref('darkModeTheme', ($event.target as HTMLSelectElement).value)"
            >
              <option
                v-for="item in darkThemes"
                :key="item.name"
                :value="item.name"
              >
                {{ themeLabel(item.name) }}
              </option>
            </select>
          </div>
        </template>

        <div class="tp-inline theme-btn-row">
          <button
            type="button"
            class="tp-btn"
            @click="openThemeFolder"
          >
            打开主题文件夹
          </button>
          <button
            type="button"
            class="tp-btn"
            @click="galleryOpen = true"
          >
            预览主题画廊
          </button>
          <button
            id="setting-customCssToggle"
            type="button"
            class="tp-btn"
            @click="customCssOpen = !customCssOpen"
          >
            {{ customCssOpen ? '收起自定义 CSS' : '自定义 CSS' }}
          </button>
        </div>

        <textarea
          v-if="customCssOpen"
          id="setting-customCss"
          class="custom-css-box"
          rows="7"
          placeholder="在此输入自定义 CSS 覆盖规则…"
          :value="customCss"
          @change="setPref('customCss', ($event.target as HTMLTextAreaElement).value)"
        />
      </div>
    </div>

    <!-- 主题预览弹窗 -->
    <el-dialog
      v-model="galleryOpen"
      title="选择主题"
      width="min(680px, 90vw)"
      align-center
      append-to-body
      destroy-on-close
    >
      <div class="gallery-grid">
        <button
          v-for="item in themes"
          :key="item.name"
          type="button"
          class="gallery-card"
          :class="{ active: theme === item.name }"
          @click="selectThemeFromGallery(item.name)"
        >
          <theme-preview :name="item.name" />
          <div class="gallery-card-name">
            <span>{{ themeLabel(item.name) }}</span>
            <span v-if="theme === item.name">✓</span>
          </div>
        </button>
      </div>
      <template #footer>
        <el-button @click="galleryOpen = false">
          {{ t('common.ok') }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useI18n } from 'vue-i18n'
import { isDarkThemeId } from 'common/theme'
import { usePreferencesStore, type PreferencesState } from '@/store/preferences'
import { zoomOptions } from '../general/config'
import { themes, typoraClassicThemes, themeLabel } from '../theme/config'
import ThemePreview from '../theme/preview.vue'
import { isMac } from '@/util'

const { t } = useI18n()
const store = usePreferencesStore()
const galleryOpen = ref(false)
const customCssOpen = ref(false)

const {
  titleBarStyle,
  fontSize,
  codeFontSize,
  lineHeight,
  editorLineWidth,
  zoom,
  hideScrollbar,
  smoothScrolling,
  theme,
  followSystemTheme,
  lightModeTheme,
  darkModeTheme,
  customCss
} = storeToRefs(store)

const classicSet = new Set(typoraClassicThemes.map((i) => i.name))
const extraThemes = computed(() => themes.filter((i) => !classicSet.has(i.name)))
const lightThemes = computed(() => themes.filter((i) => !isDarkThemeId(i.name)))
const darkThemes = computed(() => themes.filter((i) => isDarkThemeId(i.name)))

const setPref = (type: keyof PreferencesState, value: unknown): void => {
  store.SET_SINGLE_PREFERENCE({ type, value })
}

const onLineWidthChange = (inputEl: HTMLInputElement): void => {
  const value = inputEl.value.trim()
  if (/^(?:$|[0-9]+(?:ch|px|%))$/.test(value)) {
    setPref('editorLineWidth', value)
  } else {
    inputEl.value = editorLineWidth.value
  }
}

const openThemeFolder = async (): Promise<void> => {
  await window.electron.ipcRenderer.invoke('mt::themes::open-folder')
}

const selectThemeFromGallery = (name: string): void => {
  setPref('followSystemTheme', false)
  setPref('theme', name)
  galleryOpen.value = false
}
</script>

<style scoped>
.theme-btn-row {
  margin-top: 4px;
}

.custom-css-box {
  width: 100%;
  max-width: 440px;
  box-sizing: border-box;
  padding: 8px;
  border: 1px solid var(--tp-border);
  border-radius: 2px;
  background: var(--tp-input-bg);
  color: var(--tp-text);
  font-family: Consolas, monospace;
  font-size: 12px;
  resize: vertical;
}

.gallery-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 10px;
  max-height: 58vh;
  overflow-y: auto;
}

.gallery-card {
  display: flex;
  flex-direction: column;
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--floatBorderColor, #d0d7de);
  border-radius: 4px;
  background: var(--editorBgColor, #ffffff);
  color: var(--editorColor, #333333);
  cursor: pointer;
  font: inherit;
  transition: border-color 0.12s ease, box-shadow 0.12s ease;
}

.gallery-card:hover {
  border-color: var(--themeColor, #4183c4);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.gallery-card.active {
  border-color: var(--themeColor, #4183c4);
  box-shadow: 0 0 0 1px var(--themeColor, #4183c4);
}

.gallery-card-name {
  display: flex;
  justify-content: space-between;
  padding: 6px 10px;
  font-size: 12.5px;
  border-top: 1px solid var(--editorColor10, #e7eaed);
}
</style>
