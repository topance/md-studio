<template>
  <div class="pref-sidebar">
    <section class="search-wrapper">
      <el-autocomplete
        v-model="state"
        :show-arrow="false"
        clearable
        value-key="preference"
        :debounce="0"
        popper-class="pref-dropdown pref-autocomplete"
        :fetch-suggestions="querySearch"
        :placeholder="t('preferences.search.placeholder')"
        :trigger-on-focus="false"
        :aria-label="t('preferences.search.placeholder')"
        @select="handleSelect"
      >
        <template #default="{ item }">
          <div class="name">
            {{ item.category }}<span v-if="item.accelerator"> · {{ item.accelerator }}</span>
          </div>
          <span class="addr">{{ item.preference }}</span>
        </template>
      </el-autocomplete>
    </section>
    <section class="category">
      <button
        v-for="c of visibleCategories"
        :key="c.label"
        type="button"
        class="item"
        :class="{ active: isCategoryActive(c.label) }"
        :aria-current="isCategoryActive(c.label) ? 'page' : undefined"
        @click="handleCategoryItemClick(c)"
      >
        <span>{{ c.name }}</span>
      </button>
    </section>
  </div>
</template>

<script setup lang="ts">
import { getCategory, getTranslatedSearchContent, matchesSearch, type SearchEntry } from './config'
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useKeybindingsStore } from '@/store/keybindings'
import { getKeybindingSearchContent } from './keybindingSearch'
import { openSetting } from '../settingLocation'
import '../common/dropdownAppearance.css'

const { t } = useI18n()
const router = useRouter()
const route = useRoute()
const currentCategory = computed(() => String(route.name || 'files'))
const state = ref('')
const keybindings = useKeybindingsStore()
const entries = computed(() => [...getTranslatedSearchContent(), ...getKeybindingSearchContent(keybindings.commands)])

// Match Typora's 7 clean text-only sidebar categories; Keybindings opens from General -> Customize Key Bindings
const visibleCategories = computed(() =>
  getCategory().filter((c) => c.label !== 'keybindings')
)

const isCategoryActive = (label: string): boolean => {
  if (currentCategory.value === 'keybindings') {
    return label === 'general'
  }
  return label === currentCategory.value
}

const querySearch = (query: string, callback: (results: SearchEntry[]) => void): void => {
  callback(entries.value.filter(entry => matchesSearch(entry, query)))
}
const handleSelect = (item: SearchEntry | undefined): void => {
  if (item) void openSetting(router, item.routeCategory, item.key)
}
const handleCategoryItemClick = (item: { path: string }): void => {
  void router.push({ path: item.path })
}
const onIpcCategoryChange = (_event: unknown, category: unknown): void => {
  if (typeof category !== 'string') return
  const target = getCategory().find(item => item.label === category)
  if (target) void router.push({ path: target.path })
}
let removeTabListener: (() => void) | null = null
onMounted(() => {
  void keybindings.ensureLoaded()
  removeTabListener = window.electron.ipcRenderer.on('settings::change-tab', onIpcCategoryChange)
})
onUnmounted(() => {
  removeTabListener?.()
  removeTabListener = null
})
</script>

<style>
.pref-sidebar {
  -webkit-app-region: drag;
  display: flex;
  flex-direction: column;
  background: var(--tp-bg, #fafafa);
  width: var(--prefSideBarWidth);
  height: 100vh;
  padding: 26px 14px 16px 14px;
  box-sizing: border-box;
  flex-shrink: 0;
}

.search-wrapper {
  -webkit-app-region: no-drag;
  margin: 0 0 22px;
}

.pref-sidebar .el-autocomplete {
  width: 100%;

  & .el-input__wrapper {
    background: var(--tp-input-bg, #ffffff);
    border-radius: 6px;
    box-shadow: 0 0 0 1px var(--tp-border, #d0d7de) inset;
    padding: 0 9px;
    min-height: 28px;
  }

  & .el-input__wrapper.is-focus {
    box-shadow: 0 0 0 1px var(--tp-accent, #4183c4) inset;
  }

  & .el-input__inner {
    border: none;
    background: transparent;
    font-size: 13px;
    height: 26px;
    line-height: 26px;
    color: var(--tp-text, #333333);
  }
}

.pref-autocomplete {
  & li {
    line-height: normal;
    padding: 7px 10px;

    & .name {
      text-overflow: ellipsis;
      overflow: hidden;
      font-weight: 600;
      font-size: 12px;
      color: var(--editorColor50);
    }
    & .addr {
      font-size: 13px;
      color: var(--editorColor);
    }
  }
}

.category {
  -webkit-app-region: no-drag;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 2px;

  & .item {
    border: 0;
    background: transparent;
    text-align: left;
    font-family: inherit;
    width: 100%;
    height: 32px;
    font-size: 13px;
    color: var(--tp-text, #333333);
    padding: 0 12px;
    border-radius: 6px;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    cursor: pointer;
    user-select: none;
    transition: background-color 0.1s ease, color 0.1s ease;

    &:hover:not(.active) {
      background: var(--sideBarItemHoverBgColor, rgba(0, 0, 0, 0.04));
    }

    &.active {
      background: var(--tp-nav-active-bg, rgba(0, 0, 0, 0.065));
      color: var(--tp-nav-active-fg, #1f2328);
      font-weight: 600;
    }
  }
}
</style>
