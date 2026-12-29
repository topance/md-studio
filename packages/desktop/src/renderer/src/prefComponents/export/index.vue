<template>
  <div class="pref-export">
    <compound>
      <template #head>
        <h6 class="title">
          {{ t('preferences.export.builtInTitle') }}
        </h6>
      </template>
      <template #children>
        <p class="export-intro">
          {{ t('preferences.export.builtInNote') }}
        </p>
        <div class="export-format-grid">
          <div
            v-for="fmt in builtInFormats"
            :key="fmt.ext"
            class="export-format-card"
          >
            <div class="export-format-head">
              <span class="export-format-name">{{ fmt.name }}</span>
              <span class="export-format-badge">{{ fmt.ext }}</span>
            </div>
            <div class="export-format-desc">
              {{ fmt.desc }}
            </div>
          </div>
        </div>
      </template>
    </compound>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import Compound from '../common/compound/index.vue'

const { t } = useI18n()

const cleanLabel = (label: string): string => label.replace(/(?:\.{3}|…)\s*$/, '').trim()

const builtInFormats = computed(() => [
  {
    name: cleanLabel(t('menu.file.exportPdf')),
    ext: '.pdf',
    desc: t('preferences.export.pdfDesc')
  },
  {
    name: cleanLabel(t('menu.file.exportDocx')),
    ext: '.docx',
    desc: t('preferences.export.docxDesc')
  },
  {
    name: cleanLabel(t('menu.file.exportHtml')),
    ext: '.html',
    desc: t('preferences.export.htmlDesc')
  },
  {
    name: cleanLabel(t('menu.file.exportPng')),
    ext: '.png',
    desc: t('preferences.export.pngDesc')
  }
])
</script>

<style scoped>
.export-intro {
  margin: 0 0 12px;
  font-size: 13px;
  color: var(--editorColor50);
  line-height: 1.5;
}

.export-format-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.export-format-card {
  padding: 12px 14px;
  border: 1px solid var(--editorColor10);
  border-radius: 6px;
  background: var(--sideBarBgColor);
}

.export-format-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 4px;
}

.export-format-name {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--editorColor);
}

.export-format-badge {
  font-size: 11px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  padding: 1px 6px;
  border-radius: 4px;
  background: var(--editorColor10);
  color: var(--editorColor80);
}

.export-format-desc {
  font-size: 12px;
  color: var(--editorColor50);
  line-height: 1.45;
}
</style>
