<template>
  <div class="tp-page">
    <h4 class="tp-title">
      {{ t('preferences.categories.images') }}
    </h4>

    <!-- 插入图片时... -->
    <div class="tp-row">
      <div class="tp-left">
        <span class="tp-label">插入图片时…</span>
      </div>
      <div class="tp-right">
        <select
          id="setting-imageInsertAction"
          class="tp-select"
          :value="imageInsertAction"
          @change="setPref('imageInsertAction', ($event.target as HTMLSelectElement).value)"
        >
          <option value="path">
            无特殊操作
          </option>
          <option value="folder">
            复制到指定路径
          </option>
          <option value="upload">
            上传图片
          </option>
        </select>

        <template v-if="imageInsertAction === 'folder' || imageInsertAction === 'path'">
          <div class="tp-inline">
            <input
              id="setting-imageRelativeDirectoryName"
              type="text"
              class="tp-input"
              :value="imageRelativeDirectoryName"
              placeholder="./assets"
              @change="setPref('imageRelativeDirectoryName', ($event.target as HTMLInputElement).value.trim() || 'assets')"
            >
            <button
              id="setting-imageFolderPath"
              type="button"
              class="tp-icon-btn"
              title="选择全局图片文件夹"
              @click="chooseGlobalImageFolder"
            >
              📁
            </button>
          </div>
          <p class="tp-note">
            当前全局图片目录：{{ imageFolderPath || '未设置（将使用文档旁相对目录）' }}
          </p>
        </template>
      </div>
    </div>

    <!-- 图片语法偏好 -->
    <div class="tp-row">
      <div class="tp-left">
        <span class="tp-label">图片语法偏好</span>
      </div>
      <div class="tp-right">
        <div class="tp-inline-between">
          <label
            id="setting-imagePreferRelativeDirectory"
            class="tp-check"
          >
            <input
              type="checkbox"
              :checked="imagePreferRelativeDirectory"
              @change="setPref('imagePreferRelativeDirectory', ($event.target as HTMLInputElement).checked)"
            >
            <span>优先使用相对路径</span>
          </label>
          <span
            class="tp-help"
            title="插入图片时自动使用相对当前 Markdown 文件的相对路径"
          >?</span>
        </div>

        <div
          v-if="imagePreferRelativeDirectory"
          class="tp-kv-row"
        >
          <span class="tp-kv-label">相对路径基准</span>
          <select
            id="setting-imageRelativeDirectoryBase"
            class="tp-select"
            :value="imageRelativeDirectoryBase"
            @change="setPref('imageRelativeDirectoryBase', ($event.target as HTMLSelectElement).value)"
          >
            <option value="file">
              相对于当前文件目录
            </option>
            <option value="folder">
              相对于项目根目录
            </option>
          </select>
        </div>
      </div>
    </div>

    <!-- 上传服务设定 -->
    <div class="tp-row">
      <div class="tp-left">
        <span class="tp-label">上传服务设定</span>
      </div>
      <div
        id="setting-imageUploader"
        class="tp-right"
      >
        <uploader />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { useI18n } from 'vue-i18n'
import { usePreferencesStore, type PreferencesState } from '@/store/preferences'
import Uploader from '../image/components/uploader/index.vue'

const { t } = useI18n()
const store = usePreferencesStore()
const {
  imageInsertAction,
  imageFolderPath,
  imagePreferRelativeDirectory,
  imageRelativeDirectoryBase,
  imageRelativeDirectoryName
} = storeToRefs(store)

const setPref = (type: keyof PreferencesState, value: unknown): void => {
  store.SET_SINGLE_PREFERENCE({ type, value })
}

const chooseGlobalImageFolder = (): void => {
  window.electron.ipcRenderer.send('mt::ask-for-modify-image-folder-path', imageFolderPath.value)
}
</script>
