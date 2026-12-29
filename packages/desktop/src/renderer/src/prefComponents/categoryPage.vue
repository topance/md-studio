<template>
  <div
    class="pref-category"
    :class="`pref-${category}`"
  >
    <files-page v-if="category === 'files'" />
    <editor-page v-else-if="category === 'editor'" />
    <image-page v-else-if="category === 'images'" />
    <markdown-page v-else-if="category === 'markdown'" />
    <export-page v-else-if="category === 'export'" />
    <appearance-page v-else-if="category === 'appearance'" />
    <general-page v-else-if="category === 'general'" />
  </div>
</template>

<script setup lang="ts">
import type { PreferenceCategoryId } from './categories'
import FilesPage from './typora/filesPage.vue'
import EditorPage from './typora/editorPage.vue'
import ImagePage from './typora/imagePage.vue'
import MarkdownPage from './typora/markdownPage.vue'
import ExportPage from './typora/exportPage.vue'
import AppearancePage from './typora/appearancePage.vue'
import GeneralPage from './typora/generalPage.vue'

defineProps<{ category: PreferenceCategoryId }>()
</script>
