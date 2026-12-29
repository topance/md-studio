<template>
  <div class="tp-page">
    <h4 class="tp-title">
      {{ t('preferences.categories.general') }}
    </h4>

    <!-- 语言 -->
    <div class="tp-row">
      <div class="tp-left">
        <div class="tp-left-head">
          <span class="tp-label">语言</span>
          <span class="tp-label-note">（重启后生效）</span>
        </div>
      </div>
      <div class="tp-right">
        <select
          id="setting-language"
          class="tp-select"
          :value="language"
          @change="setPref('language', ($event.target as HTMLSelectElement).value)"
        >
          <option
            v-for="opt in languageOptions"
            :key="opt.value"
            :value="opt.value"
          >
            {{ opt.label }}
          </option>
        </select>
      </div>
    </div>

    <!-- 快捷键 -->
    <div class="tp-row">
      <div class="tp-left">
        <span class="tp-label">快捷键</span>
      </div>
      <div class="tp-right">
        <button
          type="button"
          class="tp-btn"
          @click="openKeybindings"
        >
          自定义快捷键
        </button>
      </div>
    </div>

    <!-- 默认打开模式 -->
    <div class="tp-row">
      <div class="tp-left">
        <span class="tp-label">打开模式</span>
      </div>
      <div class="tp-right">
        <select
          id="setting-defaultOpenMode"
          class="tp-select"
          :value="defaultOpenMode"
          @change="setPref('defaultOpenMode', ($event.target as HTMLSelectElement).value)"
        >
          <option value="edit">
            编辑模式（默认）
          </option>
          <option value="read">
            只读阅读模式
          </option>
        </select>
      </div>
    </div>

    <!-- 高级设置 -->
    <div class="tp-row">
      <div class="tp-left">
        <span class="tp-label">高级设置</span>
      </div>
      <div class="tp-right">
        <div class="tp-inline">
          <button
            type="button"
            class="tp-btn"
            @click="openConfigFolder"
          >
            打开高级设置
          </button>
          <button
            type="button"
            class="tp-btn"
            @click="openKeybindingsFile"
          >
            打开快捷键配置文件
          </button>
        </div>
        <p class="tp-note">
          点击「打开高级设置」将直接打开本地配置文件夹，可备份或编辑 preferences.json。
        </p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useI18n } from 'vue-i18n'
import { usePreferencesStore, type PreferencesState } from '@/store/preferences'
import { getLanguageOptions } from '../general/config'

const { t } = useI18n()
const router = useRouter()
const store = usePreferencesStore()

const { language, defaultOpenMode } = storeToRefs(store)
const languageOptions = computed(() => getLanguageOptions())

const setPref = (type: keyof PreferencesState, value: unknown): void => {
  store.SET_SINGLE_PREFERENCE({ type, value })
}

const openKeybindings = (): void => {
  void router.push('/preference/keybindings')
}

const openConfigFolder = async (): Promise<void> => {
  await window.electron.ipcRenderer.invoke('mt::preferences::open-config-folder')
}

const openKeybindingsFile = (): void => {
  window.electron.ipcRenderer.send('mt::open-keybindings-config')
}
</script>
