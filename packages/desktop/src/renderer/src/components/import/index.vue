<template>
  <el-dialog
    v-model="showImport"
    :show-close="true"
    :modal="true"
    append-to-body
    align-center
    class="studio-import-dialog"
    width="480px"
  >
    <template #header>
      <span class="el-dialog__title">{{ t('import.title') }}</span>
    </template>
    <div class="import-body">
      <div
        class="drop-container"
        :class="{ active: isOver }"
        @dragenter.prevent="dragOverHandler"
        @dragover.prevent="dragOverHandler"
        @dragleave="dragLeaveHandler"
        @drop.prevent="dropHandler"
      >
        <img
          class="import-icon"
          :src="importIconUrl"
          alt=""
        >
        <div class="drop-title">
          {{ t('import.title') }}
        </div>
        <p class="drop-desc">
          {{ t('import.description') }}
        </p>
      </div>
      <div class="file-list">
        <span>.md</span>
        <span>.html</span>
        <span>.docx</span>
        <span>.tex</span>
        <span>.wiki</span>
      </div>
    </div>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import bus from '@/bus'
import importIconUrl from '@/assets/icons/import_file.svg?url'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const showImport = ref(false)
const isOver = ref(false)

const showDialog = (value: unknown): void => {
  const boolean = Boolean(value)
  if (boolean !== showImport.value) {
    showImport.value = boolean
  }
}

const dragOverHandler = (): void => {
  isOver.value = true
}

const dragLeaveHandler = (): void => {
  isOver.value = false
}

const dropHandler = (e: DragEvent): void => {
  isOver.value = false
  const fileList: string[] = []
  e.preventDefault()
  if (!e.dataTransfer) return
  if (e.dataTransfer.files.length > 0) {
    for (const file of Array.from(e.dataTransfer.files)) {
      fileList.push(window.electron.webUtils.getPathForFile(file))
    }
  } else {
    for (const file of Array.from(e.dataTransfer.items)) {
      if (file.kind === 'file') {
        const asFile = file.getAsFile()
        if (asFile) {
          fileList.push(window.electron.webUtils.getPathForFile(asFile))
        }
      }
    }
  }
  window.electron.ipcRenderer.send('mt::window::drop', fileList)
}

onMounted(() => {
  bus.on('importDialog', showDialog)
})

onBeforeUnmount(() => {
  bus.off('importDialog', showDialog)
})
</script>

<style>
.studio-import-dialog .import-body {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.studio-import-dialog .drop-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 28px 20px;
  border-radius: 4px;
  background: var(--sideBarBgColor, #fafafa);
  border: 1px dashed var(--floatBorderColor, #c8c8c8);
  color: var(--editorColor, #333333);
  text-align: center;
  -webkit-app-region: no-drag;
  app-region: no-drag;
  transition: border-color 0.12s ease, background-color 0.12s ease;
}

.studio-import-dialog .drop-container.active {
  border-color: var(--themeColor, #4183c4);
  background: var(--itemBgColor, rgba(0, 0, 0, 0.04));
}

.studio-import-dialog .import-icon {
  width: 36px;
  height: 44px;
  margin-bottom: 10px;
  opacity: 0.72;
}

.studio-import-dialog .drop-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--editorColor, #333333);
}

.studio-import-dialog .drop-desc {
  margin: 4px 0 0;
  font-size: 12px;
  color: var(--editorColor50, #777777);
}

.studio-import-dialog .file-list {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
}

.studio-import-dialog .file-list span {
  padding: 3px 10px;
  border-radius: 3px;
  border: 1px solid var(--editorColor10, #e7eaed);
  background: var(--sideBarBgColor, #fafafa);
  color: var(--editorColor60, #555555);
  font-size: 12px;
  font-family: "Cascadia Code", "JetBrains Mono", Consolas, monospace;
}
</style>
