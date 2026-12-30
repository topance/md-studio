<template>
  <el-dialog
    v-model="showAboutDialog"
    :show-close="true"
    :modal="true"
    append-to-body
    align-center
    class="studio-about-dialog studio-dialog--frameless-header"
    width="380px"
  >
    <div class="about-content">
      <img
        class="about-logo"
        :src="MarkTextLogo"
        alt="MD Studio"
      >
      <h3 class="about-name">
        {{ name }}
      </h3>
      <div class="about-version">
        {{ store.appVersion }}
      </div>
      <div class="about-meta">
        <div>{{ copyright }}</div>
        <div>{{ copyrightContributors }}</div>
      </div>
    </div>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, ref, onMounted, onBeforeUnmount } from 'vue'
import { useMainStore } from '@/store'
import bus from '../../bus'
import MarkTextLogo from '../../assets/images/logo.png'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

const name = 'MD Studio'
const copyright = computed(() => t('about.copyright', { year: new Date().getFullYear() }))
const copyrightContributors = computed(() => t('about.copyrightContributors'))
const showAboutDialog = ref(false)

const store = useMainStore()

const showDialog = (): void => {
  showAboutDialog.value = true
  bus.emit('editor-blur')
}

onMounted(() => {
  bus.on('aboutDialog', showDialog)
})

onBeforeUnmount(() => {
  bus.off('aboutDialog', showDialog)
})
</script>

<style>
.studio-about-dialog .el-dialog__body {
  padding: 6px 24px 26px !important;
}

.studio-about-dialog .about-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.studio-about-dialog .about-logo {
  width: 64px;
  height: 64px;
  display: block;
  margin-bottom: 12px;
}

.studio-about-dialog .about-name {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  line-height: 1.4;
  color: var(--editorColor, #333333);
}

.studio-about-dialog .about-version {
  margin-top: 4px;
  font-size: 12px;
  color: var(--editorColor50, #777777);
  font-family: "Cascadia Code", "JetBrains Mono", Consolas, monospace;
}

.studio-about-dialog .about-meta {
  margin-top: 16px;
  padding-top: 14px;
  width: 100%;
  border-top: 1px solid var(--editorColor10, #e7eaed);
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
  line-height: 1.5;
  color: var(--editorColor50, #777777);
}
</style>
