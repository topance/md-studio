<template>
  <div
    class="pref-container"
    :class="{ 'is-mac': isMac }"
  >
    <title-bar v-if="showCustomTitleBar" />
    <side-bar />
    <div
      class="pref-content"
      :class="{ frameless: titleBarStyle === 'custom' || isMac }"
    >
      <div
        v-if="!showCustomTitleBar && isMac"
        class="title-bar"
      />
      <router-view
        :key="route.path"
        class="pref-setting"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, watch, onMounted, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { usePreferencesStore } from '@/store/preferences'
import { storeToRefs } from 'pinia'
import TitleBar from '@/prefComponents/common/titlebar.vue'
import SideBar from '@/prefComponents/sideBar/index.vue'
import { addThemeStyle } from '@/util/theme'
import { useSettingLocation } from '@/prefComponents/settingLocation'
import { DEFAULT_STYLE } from '@/config'
import { isMac } from '@/util'
import { useI18n } from 'vue-i18n'
import '@/prefComponents/common/prefForm.css'

useSettingLocation()
const route = useRoute()
const { t } = useI18n()
const preferencesStore = usePreferencesStore()

watch(
  () => t('preferences.title'),
  (title) => {
    if (title) document.title = title
  },
  { immediate: true }
)

watch(
  () => route.path,
  () => {
    nextTick(() => {
      const container = document.querySelector('.pref-setting')
      if (container && !route.query.setting) {
        container.scrollTop = 0
      }
    })
  }
)

const { theme, titleBarStyle } = storeToRefs(preferencesStore)

const showCustomTitleBar = computed(() => !isMac && titleBarStyle.value === 'custom')

watch(theme, (newValue, oldValue) => {
  if (newValue !== oldValue) {
    addThemeStyle(newValue)
  }
})

onMounted(() => {
  nextTick(() => {
    const state = window.marktext?.initialState ?? DEFAULT_STYLE
    addThemeStyle(state.theme ?? DEFAULT_STYLE.theme)

    preferencesStore.ASK_FOR_USER_PREFERENCE()
  })
})
</script>

<style>
.pref-container {
  --prefSideBarWidth: 196px;

  width: 100vw;
  height: 100vh;
  max-width: 100vw;
  max-height: 100vh;
  position: fixed;
  top: 0;
  left: 0;
  display: flex;
  background: var(--tp-bg, #fafafa);
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft YaHei", "PingFang SC", sans-serif;

  &.is-mac .pref-sidebar {
    padding-top: var(--titleBarHeight);
  }

  & h1,
  & h2,
  & h3,
  & h4,
  & h5,
  & h6 {
    color: var(--editorColor);
    font-weight: 500;
    line-height: 1.4;
  }

  & h4 {
    margin: 0 0 22px;
    font-size: 24px;
    font-weight: 400;
  }

  & h5 {
    font-size: 14px;
  }

  & h6 {
    margin: 0;
    font-size: 13px;
    font-weight: 600;
  }

  & .notes {
    display: block;
    margin: 4px 0 0;
    font-style: normal;
    font-size: 12px;
    color: var(--editorColor50);
    line-height: 1.45;
    overflow-wrap: anywhere;
  }

  & .pref-content {
    position: relative;
    flex: 1;
    display: flex;
    flex-direction: column;
    max-width: calc(100vw - var(--prefSideBarWidth));
    background: var(--tp-bg, #fafafa);
    & .title-bar {
      width: 100%;
      height: var(--titleBarHeight);
      position: fixed;
      top: 0;
      right: 0;
      -webkit-app-region: drag;
    }
    & .pref-setting {
      container-type: inline-size;
      padding: 26px 40px 44px 36px;
      flex: 1;
      height: 100vh;
      box-sizing: border-box;
      overflow: auto;
    }
    @media (max-width: 640px) {
      & .pref-setting {
        padding: 20px 18px 36px 18px;
      }
    }
    & span,
    & div,
    & h1,
    & h2,
    & h3,
    & h4,
    & h5,
    & h6 {
      user-select: none;
    }
  }
  & .pref-content.frameless .pref-setting {
    margin-top: var(--titleBarHeight);
    padding-top: 12px;
  }
}
</style>

<style>
.is-search-target {
  animation: preference-location 1.8s ease-out;
  outline-offset: 4px;
}
@keyframes preference-location {
  from { outline: 2px solid #0075ff; }
  to { outline: 2px solid transparent; }
}
@media (prefers-reduced-motion: reduce) {
  .is-search-target { animation-duration: 0.1s; }
}
</style>
