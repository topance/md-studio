<template>
  <div class="pref-theme">
    <h4 v-if="!embedded">
      {{ t('preferences.theme.title') }}
    </h4>
    <compound>
      <template #head>
        <div class="theme-section-head">
          <h6 class="title">
            {{ t('preferences.theme.title') }}
          </h6>
          <div class="theme-head-actions">
            <button
              type="button"
              class="studio-pref-btn"
              @click="openThemeFolder"
            >
              {{ t('preferences.theme.openThemeFolder') }}
            </button>
            <button
              type="button"
              class="studio-pref-btn"
              @click="openPicker('theme')"
            >
              {{ t('preferences.theme.moreThemes') }}
            </button>
          </div>
        </div>
      </template>
      <template #children>
        <bool
          id="setting-followSystemTheme"
          :description="preferenceLabel('followSystemTheme')"
          :notes="followSystemTheme ? t('preferences.theme.followSystemNote') : ''"
          :bool="followSystemTheme"
          :on-change="value => onSelectChange('followSystemTheme', value)"
        />
        <section id="setting-theme">
          <div
            v-if="!followSystemTheme"
            class="studio-theme-gallery"
          >
            <button
              v-for="item in typoraClassicThemes"
              :key="item.name"
              type="button"
              class="studio-theme-card"
              :class="{ active: theme === item.name }"
              :aria-pressed="theme === item.name"
              @click="onSelectChange('theme', item.name)"
            >
              <theme-preview :name="item.name" />
              <div class="studio-theme-card-foot">
                <span>{{ themeLabel(item.name) }}</span>
                <span
                  v-if="theme === item.name"
                  class="card-check"
                  aria-hidden="true"
                >✓</span>
              </div>
            </button>
          </div>
          <div
            v-if="!followSystemTheme && !isClassicTheme"
            class="active-extra-theme"
          >
            <theme-choice
              :description="preferenceLabel('theme')"
              :value="theme"
              @choose="openPicker('theme')"
            />
          </div>
          <div
            v-else-if="followSystemTheme"
            class="theme-mode-choices"
          >
            <theme-choice
              v-for="key in modeThemeKeys"
              :id="`setting-${key}`"
              :key="key"
              :description="preferenceLabel(key)"
              :value="key === 'lightModeTheme' ? lightModeTheme : darkModeTheme"
              @choose="openPicker(key)"
            />
          </div>
        </section>
      </template>
    </compound>
    <details
      id="setting-customCss"
      class="custom-css"
    >
      <summary>{{ preferenceLabel('customCss') }}</summary>
      <textarea
        class="custom-css-input"
        rows="8"
        :aria-label="preferenceLabel('customCss')"
        :value="customCss"
        @change="event => onSelectChange('customCss', (event.target as HTMLTextAreaElement).value)"
      />
    </details>
    <el-dialog
      v-model="pickerOpen"
      class="theme-picker"
      :title="t('preferences.theme.chooseFor', { name: preferenceLabel(pickerTarget) })"
      width="min(680px, 90vw)"
      align-center
      append-to-body
      destroy-on-close
    >
      <div class="theme-picker-tools">
        <el-input
          v-model="query"
          :aria-label="t('preferences.theme.searchThemes')"
          :placeholder="t('preferences.theme.searchThemes')"
          clearable
        />
        <el-select
          v-if="pickerTarget === 'theme'"
          v-model="filter"
          :show-arrow="false"
          popper-class="pref-dropdown"
          :aria-label="t('preferences.theme.filterLabel')"
        >
          <el-option
            v-for="option in filterOptions"
            :key="option"
            :value="option"
            :label="t(`preferences.theme.filter.${option}`)"
          />
        </el-select>
      </div>
      <p
        v-if="visibleThemes.length === 0"
        role="status"
      >
        {{ t('preferences.theme.noResults') }}
      </p>
      <div class="theme-picker-grid">
        <button
          v-for="item in visibleThemes"
          :key="item.name"
          type="button"
          class="theme-option"
          :class="{ active: selectedTheme === item.name }"
          :aria-label="themeLabel(item.name)"
          :aria-pressed="selectedTheme === item.name"
          @click="selectTheme(item.name)"
        >
          <theme-preview :name="item.name" />
          <span>{{ themeLabel(item.name) }}</span>
        </button>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useI18n } from 'vue-i18n'
import { isDarkThemeId } from 'common/theme'
import { usePreferencesStore, type PreferencesState } from '@/store/preferences'
import { preferenceLabel } from '../registry'
import Bool from '../common/bool/index.vue'
import Compound from '../common/compound/index.vue'
import ThemeChoice from './choice.vue'
import ThemePreview from './preview.vue'
import { themes, typoraClassicThemes, themeLabel } from './config'

defineProps<{ embedded?: boolean }>()
const { t } = useI18n()
const store = usePreferencesStore()
const { theme, followSystemTheme, lightModeTheme, darkModeTheme, customCss } = storeToRefs(store)
const modeThemeKeys = ['lightModeTheme', 'darkModeTheme'] as const
const filterOptions = ['all', 'light', 'dark'] as const
type ThemeTarget = 'theme' | (typeof modeThemeKeys)[number]
const pickerTarget = ref<ThemeTarget>('theme')
const pickerOpen = ref(false)
const query = ref('')
const filter = ref<(typeof filterOptions)[number]>('all')
const isClassicTheme = computed(() => typoraClassicThemes.some((item) => item.name === theme.value))
const selectedTheme = computed(() => store[pickerTarget.value])
const visibleThemes = computed(() => themes.filter(item => {
  const mode = pickerTarget.value === 'theme' ? filter.value : pickerTarget.value === 'lightModeTheme' ? 'light' : 'dark'
  const matchesMode = mode === 'all' || isDarkThemeId(item.name) === (mode === 'dark')
  return matchesMode && themeLabel(item.name).toLocaleLowerCase().includes(query.value.trim().toLocaleLowerCase())
}))
const openPicker = (target: ThemeTarget): void => {
  pickerTarget.value = target
  query.value = ''
  filter.value = 'all'
  pickerOpen.value = true
}
const selectTheme = (name: string): void => {
  onSelectChange(pickerTarget.value, name)
  pickerOpen.value = false
}
const openThemeFolder = async (): Promise<void> => {
  await window.electron.ipcRenderer.invoke('mt::themes::open-folder')
}
const onSelectChange = (type: keyof PreferencesState, value: unknown): void => {
  store.SET_SINGLE_PREFERENCE({ type, value })
}
</script>

<style>
.theme-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.theme-head-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.studio-pref-btn {
  appearance: none;
  border: 1px solid var(--editorColor10);
  background: var(--editorBgColor);
  color: var(--editorColor);
  font: inherit;
  font-size: 12px;
  padding: 4px 10px;
  border-radius: 4px;
  cursor: pointer;
  transition: border-color 0.12s ease, background-color 0.12s ease;
}

.studio-pref-btn:hover {
  border-color: var(--themeColor);
  color: var(--themeColor);
}

.studio-theme-gallery {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-top: 10px;
}

.studio-theme-card {
  display: flex;
  flex-direction: column;
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--editorColor10);
  border-radius: 6px;
  background: var(--editorBgColor);
  color: var(--editorColor);
  cursor: pointer;
  font: inherit;
  text-align: left;
  transition: border-color 0.14s ease, box-shadow 0.14s ease;
}

.studio-theme-card:hover {
  border-color: var(--themeColor);
}

.studio-theme-card.active {
  border-color: var(--themeColor);
  box-shadow: 0 0 0 2px var(--themeColor10, rgba(65, 131, 196, 0.22));
}

.studio-theme-card .theme-preview {
  border-radius: 0;
  padding: 10px 12px;
  gap: 3px;
  font-size: 11.5px;
}

.studio-theme-card .theme-preview strong {
  font-size: 18px;
}

.studio-theme-card-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 10px;
  font-size: 12.5px;
  font-weight: 500;
  border-top: 1px solid var(--editorColor10);
  background: var(--sideBarBgColor);
}

.card-check {
  color: var(--themeColor);
  font-weight: 700;
}

.active-extra-theme {
  margin-top: 12px;
}

.custom-css {
  margin: 0 0 22px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--editorColor10);
  color: var(--editorColor);
  font-size: 13.5px;
}
.custom-css summary {
  cursor: pointer;
  font-weight: 500;
}
.custom-css-input {
  width: 100%;
  box-sizing: border-box;
  margin-top: 10px;
  padding: 10px;
  border: 1px solid var(--editorColor10);
  border-radius: 5px;
  background: var(--sideBarBgColor);
  color: var(--editorColor);
  resize: vertical;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12.5px;
}
.theme-picker {
  background: var(--floatBgColor);
  color: var(--editorColor);
  --el-text-color-primary: var(--editorColor);
  --el-text-color-regular: var(--editorColor);
  --el-bg-color: var(--floatBgColor);
  --el-fill-color-blank: var(--floatBgColor);
  --el-border-color: var(--editorColor10);
  --el-color-primary: var(--themeColor);
}
.theme-picker-tools {
  display: flex;
  gap: 10px;
  margin-bottom: 16px;
}
.theme-picker-tools .el-input { flex: 1; }
.theme-picker-tools .el-select { width: 150px; }
.theme-picker-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
  gap: 12px;
  max-height: 58vh;
  overflow-y: auto;
  padding: 2px;
}
.theme-option {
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
.theme-option:hover {
  border-color: var(--themeColor, #4183c4);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}
.theme-option.active {
  border-color: var(--themeColor, #4183c4);
  box-shadow: 0 0 0 1px var(--themeColor, #4183c4);
}
.theme-option > span:last-child {
  padding: 7px 10px;
  font-size: 12.5px;
}
</style>
