<template>
  <el-dialog
    v-model="showRename"
    :show-close="true"
    :modal="true"
    append-to-body
    align-center
    class="studio-rename-dialog"
    width="400px"
  >
    <template #header>
      <span class="el-dialog__title">{{ t('menu.file.rename') }}</span>
    </template>
    <div class="rename-body">
      <input
        ref="search"
        v-model="tempName"
        type="text"
        class="rename-input"
        :aria-label="t('menu.file.rename')"
        @keyup.enter="confirm"
      >
    </div>
    <template #footer>
      <el-button @click="showRename = false">
        {{ t('common.cancel') }}
      </el-button>
      <el-button
        type="primary"
        @click="confirm"
      >
        {{ t('common.ok') }}
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, nextTick } from 'vue'
import bus from '../../bus'
import { useEditorStore } from '@/store/editor'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

const showRename = ref(false)
const tempName = ref('')
const search = ref<HTMLInputElement | null>(null)

const editorStore = useEditorStore()

const filename = computed(() => editorStore.currentFile?.filename ?? '')

const handleRename = (): void => {
  showRename.value = true
  tempName.value = filename.value
  nextTick(() => {
    const input = search.value
    if (!input) return
    input.focus()
    const dotIndex = tempName.value.lastIndexOf('.')
    if (dotIndex > 0) {
      input.setSelectionRange(0, dotIndex)
    } else {
      input.select()
    }
  })
}

const confirm = (): void => {
  const nextName = tempName.value.trim()
  if (!nextName) return
  editorStore.RENAME(nextName)
  showRename.value = false
}

onMounted(() => {
  bus.on('rename', handleRename)
})

onBeforeUnmount(() => {
  bus.off('rename', handleRename)
})
</script>

<style>
.studio-rename-dialog .rename-body {
  display: flex;
  flex-direction: column;
}

.studio-rename-dialog .rename-input {
  width: 100%;
  height: 28px;
  padding: 0 8px;
  box-sizing: border-box;
  border: 1px solid var(--floatBorderColor, #c8c8c8);
  border-radius: 3px;
  background: var(--inputBgColor, #ffffff);
  color: var(--editorColor, #333333);
  font-size: 13px;
  font-family: inherit;
  outline: none;
}

.studio-rename-dialog .rename-input:focus {
  border-color: var(--themeColor, #4183c4);
  box-shadow: 0 0 0 2px var(--themeColor20, rgba(65, 131, 196, 0.16));
}
</style>
