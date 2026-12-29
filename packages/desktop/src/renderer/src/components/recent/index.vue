<template>
  <div class="recent-files-projects">
    <div class="centered-group">
      <div class="empty-hint">
        {{ t('recent.noTabsOpen') }}
      </div>
      <div class="action-row">
        <button
          type="button"
          class="button-primary studio-empty-btn"
          @click="newFile"
        >
          {{ t('recent.newFile') }}
        </button>
        <button
          type="button"
          class="button studio-empty-btn"
          @click="openFolder"
        >
          {{ t('sideBar.tree.openFolder') }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useEditorStore } from '@/store/editor'
import { useProjectStore } from '@/store/project'
import { t } from '../../i18n'

const editorStore = useEditorStore()
const projectStore = useProjectStore()

const newFile = () => {
  editorStore.NEW_UNTITLED_TAB({})
}

const openFolder = () => {
  projectStore.ASK_FOR_OPEN_PROJECT()
}
</script>

<style scoped>
.recent-files-projects {
  background: var(--editorBgColor);
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  user-select: none;
}

.centered-group {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 18px;
  color: var(--editorColor50);
}

.empty-hint {
  font-size: 14px;
}

.action-row {
  display: flex;
  gap: 10px;
}

.studio-empty-btn {
  font-size: 13px;
  padding: 6px 16px;
  border-radius: 4px;
}
</style>
