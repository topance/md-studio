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
import FilesPage from './sections/filesPage.vue'
import EditorPage from './sections/editorPage.vue'
import ImagePage from './sections/imagePage.vue'
import MarkdownPage from './sections/markdownPage.vue'
import ExportPage from './sections/exportPage.vue'
import AppearancePage from './sections/appearancePage.vue'
import GeneralPage from './sections/generalPage.vue'

defineProps<{ category: PreferenceCategoryId }>()
</script>
