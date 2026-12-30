<template>
  <div
    v-show="showSearch"
    class="search-bar"
  >
    <button
      v-if="!readOnly"
      ref="replaceToggle"
      type="button"
      class="plain-button left-arrow"
      :aria-label="t('menu.edit.replace')"
      :aria-expanded="type === 'replace'"
      @click="toggleSearchType"
    >
      <el-icon
        :size="14"
        :class="{ 'arrow-right': type === 'search' }"
      >
        <ArrowDown />
      </el-icon>
    </button>
    <div class="right-controls">
      <section class="search">
        <div
          class="input-wrapper input-focus-border"
          :class="{ error: !!searchErrorMsg }"
        >
          <input
            ref="search"
            v-model="searchValue"
            type="text"
            :placeholder="t('search.searchPlaceholder')"
            @keydown="handleSearchKey"
          >
          <div class="controls">
            <span class="search-result">{{ highlightIndex + 1 }} /
              {{ highlightCount }}
            </span>
            <icon-tooltip :content="t('search.caseSensitive')">
              <button
                type="button"
                class="plain-button is-case-sensitive"
                :class="{ active: isCaseSensitive }"
                :aria-label="t('search.caseSensitive')"
                :aria-pressed="isCaseSensitive"
                @click="toggleCtrl('isCaseSensitive')"
              >
                <FindCaseIcon aria-hidden="true" />
              </button>
            </icon-tooltip>
            <icon-tooltip :content="t('search.wholeWord')">
              <button
                type="button"
                class="plain-button is-whole-word"
                :class="{ active: isWholeWord }"
                :aria-label="t('search.wholeWord')"
                :aria-pressed="isWholeWord"
                @click="toggleCtrl('isWholeWord')"
              >
                <FindWordIcon aria-hidden="true" />
              </button>
            </icon-tooltip>
            <icon-tooltip :content="t('search.useRegex')">
              <button
                type="button"
                class="plain-button is-regex"
                :class="{ active: isRegexp }"
                :aria-label="t('search.useRegex')"
                :aria-pressed="isRegexp"
                @click="toggleCtrl('isRegexp')"
              >
                <FindRegexIcon aria-hidden="true" />
              </button>
            </icon-tooltip>
          </div>
          <div
            v-if="searchErrorMsg"
            class="error-msg"
          >
            {{ searchErrorMsg }}
          </div>
        </div>
        <div class="button-group">
          <icon-tooltip :content="t('menu.edit.findPrevious')">
            <button
              type="button"
              class="button right"
              :aria-label="t('menu.edit.findPrevious')"
              :disabled="!canNavigate"
              @click="find('previous')"
            >
              <el-icon :size="14">
                <ArrowUp />
              </el-icon>
            </button>
          </icon-tooltip>
          <icon-tooltip :content="t('menu.edit.findNext')">
            <button
              type="button"
              class="button"
              :aria-label="t('menu.edit.findNext')"
              :disabled="!canNavigate"
              @click="find('next')"
            >
              <el-icon :size="14">
                <ArrowDown />
              </el-icon>
            </button>
          </icon-tooltip>
        </div>
      </section>
      <section
        v-if="type === 'replace'"
        ref="replaceControls"
        class="replace"
      >
        <div class="input-wrapper replace-input input-focus-border">
          <input
            ref="replacement"
            v-model="replaceValue"
            type="text"
            :placeholder="t('search.replacementPlaceholder')"
            @keydown="handleReplaceKey"
          >
        </div>
        <div class="button-group">
          <icon-tooltip :content="t('search.replaceAll')">
            <button
              type="button"
              class="button right"
              :aria-label="t('search.replaceAll')"
              :disabled="!canNavigate"
              @click="replace(false)"
            >
              <el-icon :size="14">
                <RefreshRight />
              </el-icon>
            </button>
          </icon-tooltip>
          <icon-tooltip :content="t('search.replaceSingle')">
            <button
              type="button"
              class="button"
              :aria-label="t('search.replaceSingle')"
              :disabled="!canNavigate"
              @click="replace(true)"
            >
              <el-icon :size="14">
                <Switch />
              </el-icon>
            </button>
          </icon-tooltip>
        </div>
      </section>
    </div>
    <icon-tooltip :content="`${t('dialog.close')} (Escape)`">
      <button
        type="button"
        class="plain-button close-search"
        :aria-label="`${t('dialog.close')} (Escape)`"
        aria-keyshortcuts="Escape"
        @click="hideSearch"
      >
        <el-icon :size="14">
          <Close />
        </el-icon>
      </button>
    </icon-tooltip>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, computed, onMounted, onBeforeUnmount, nextTick } from 'vue'
import bus from '../../bus'
import FindCaseIcon from '@/assets/icons/searchIcons/iconCase.svg'
import FindWordIcon from '@/assets/icons/searchIcons/iconWord.svg'
import FindRegexIcon from '@/assets/icons/searchIcons/iconRegex.svg'
import { useEditorStore } from '@/store/editor'
import { storeToRefs } from 'pinia'
import { useI18n } from 'vue-i18n'
import debounce from 'lodash/debounce'
import escapeRegExp from 'lodash/escapeRegExp'
import { ArrowDown, ArrowUp, Close, RefreshRight, Switch } from '@element-plus/icons-vue'
import IconTooltip from '@/components/iconTooltip/index.vue'

const { t } = useI18n()

const props = defineProps<{
  getSearchSelection: () => string
}>()

const editorStore = useEditorStore()

const showSearch = ref(false)
const isCaseSensitive = ref(false)
const isWholeWord = ref(false)
const isRegexp = ref(false)
const type = ref<'search' | 'replace'>('search')
const searchValue = ref('')
const replaceValue = ref('')
const searchErrorMsg = ref('')
const search = ref<HTMLInputElement | null>(null)
const replaceToggle = ref<HTMLButtonElement | null>(null)
const replaceControls = ref<HTMLElement | null>(null)
const replacement = ref<HTMLInputElement | null>(null)
let prefilling = false

const { currentFile } = storeToRefs(editorStore)
const readOnly = computed(() => !!currentFile.value?.readOnly)
watch(readOnly, (locked) => {
  if (!locked) return
  const focused = document.activeElement
  if (focused === replaceToggle.value || replaceControls.value?.contains(focused)) {
    search.value?.focus({ preventScroll: true })
  }
  type.value = 'search'
})
const searchMatches = computed(() => currentFile.value?.searchMatches)
const getSingleLineSelection = () => {
  const selected = props.getSearchSelection()
  return selected && !selected.includes('\n') ? selected : ''
}

watch(searchValue, () => {
  if (!showSearch.value || prefilling) return
  debouncedSearchFn()
}, { flush: 'sync' })

const prefillFromSelection = () => {
  if (document.activeElement?.closest('.search-bar')) return
  const selected = getSingleLineSelection()
  if (!selected) return
  prefilling = true
  searchValue.value = isRegexp.value ? escapeRegExp(selected) : selected
  prefilling = false
}

const refreshSearch = () => {
  debouncedSearchFn.cancel()
  nextTick(() => {
    if (!currentFile.value) return
    bus.emit('search-visibility', showSearch.value)
    searchFn(false)
  })
}

const highlightIndex = computed(() => {
  return searchMatches.value ? searchMatches.value.index : -1
})

const highlightCount = computed(() => {
  return searchMatches.value ? searchMatches.value.matches.length : 0
})
const canNavigate = computed(() => !searchErrorMsg.value && highlightCount.value > 0)

onMounted(() => {
  bus.on('find', listenFind)
  bus.on('replace', listenReplace)
  bus.on('findNext', listenFindNext)
  bus.on('findPrev', listenFindPrev)
  bus.on('file-loaded', refreshSearch)
  bus.on('file-changed', refreshSearch)
  document.addEventListener('keyup', docKeyup)
  bus.on('search-blur', blurSearch)
})

onBeforeUnmount(() => {
  bus.off('find', listenFind)
  bus.off('replace', listenReplace)
  bus.off('findNext', listenFindNext)
  bus.off('findPrev', listenFindPrev)
  bus.off('file-loaded', refreshSearch)
  bus.off('file-changed', refreshSearch)
  debouncedSearchFn.cancel()
  document.removeEventListener('keyup', docKeyup)
  bus.off('search-blur', blurSearch)
})

const toggleCtrl = (ctrl: 'isCaseSensitive' | 'isWholeWord' | 'isRegexp') => {
  debouncedSearchFn.cancel()
  switch (ctrl) {
    case 'isCaseSensitive':
      isCaseSensitive.value = !isCaseSensitive.value
      break
    case 'isWholeWord':
      isWholeWord.value = !isWholeWord.value
      break
    case 'isRegexp':
      isRegexp.value = !isRegexp.value
      break
  }
  searchFn()
}

const openSearch = (mode: 'search' | 'replace') => {
  type.value = mode
  showSearch.value = true
  bus.emit('search-visibility', true)
}

const listenFind = () => {
  debouncedSearchFn.flush()
  debouncedSearchFn.cancel()
  prefillFromSelection()
  openSearch(showSearch.value ? type.value : 'search')
  searchFn(false)
  nextTick(() => {
    search.value?.focus()
    // Select the existing term so re-opening Find types over it instead of
    // appending to the previous query (#3458).
    search.value?.select()
  })
}

const listenReplace = () => {
  if (readOnly.value) return
  debouncedSearchFn.flush()
  debouncedSearchFn.cancel()
  const focusReplacement = document.activeElement === search.value || !!getSingleLineSelection()
  prefillFromSelection()
  openSearch('replace')
  searchFn(false)
  nextTick(() => {
    const input = focusReplacement ? replacement.value : search.value
    input?.focus()
    input?.select()
  })
}

const navigate = (action: 'previous' | 'next') => {
  if (!showSearch.value) {
    openSearch('search')
  }
  if (!searchValue.value) {
    nextTick(() => search.value?.focus())
    return
  }
  find(action)
}

const listenFindNext = () => navigate('next')
const listenFindPrev = () => navigate('previous')

const docKeyup = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && !event.isComposing && showSearch.value) {
    hideSearch()
  }
}

const blurSearch = () => hideSearch()

const hideSearch = () => {
  if (!showSearch.value) return
  debouncedSearchFn.flush()
  debouncedSearchFn.cancel()
  showSearch.value = false
  bus.emit('search-visibility', false)
}

const toggleSearchType = () => {
  if (readOnly.value) return
  debouncedSearchFn.flush()
  type.value = type.value === 'search' ? 'replace' : 'search'
}

const find = (action: 'previous' | 'next') => {
  debouncedSearchFn.flush()
  if (!searchValue.value || searchErrorMsg.value) return
  bus.emit('find-action', action)
}

const focusEditorFromInput = (event: KeyboardEvent) => {
  if (event.key === 'ArrowDown' && (event.metaKey || event.ctrlKey)) {
    event.preventDefault()
    bus.emit('search-focus-editor')
  }
}

const handleSearchKey = (event: KeyboardEvent) => {
  if (event.isComposing || event.keyCode === 229) return
  if (event.key === 'Enter' && (event.metaKey || event.ctrlKey) && event.altKey && !event.shiftKey) {
    event.preventDefault()
    replace(false)
  } else if (event.key === 'Tab' && !event.shiftKey && !event.metaKey && !event.ctrlKey && !event.altKey && type.value === 'replace') {
    event.preventDefault()
    replacement.value?.focus()
  } else if (event.key === 'Enter' && !event.metaKey && !event.ctrlKey && !event.altKey) {
    event.preventDefault()
    find(event.shiftKey ? 'previous' : 'next')
  } else {
    focusEditorFromInput(event)
  }
}

const handleReplaceKey = (event: KeyboardEvent) => {
  if (event.isComposing || event.keyCode === 229) return
  if (event.key === 'Enter' && (event.metaKey || event.ctrlKey) && event.altKey && !event.shiftKey) {
    event.preventDefault()
    replace(false)
  } else if (event.key === 'Tab' && event.shiftKey && !event.metaKey && !event.ctrlKey && !event.altKey) {
    event.preventDefault()
    search.value?.focus()
  } else if (event.key === 'Enter' && !event.shiftKey && !event.altKey && !event.ctrlKey) {
    event.preventDefault()
    replace(!event.metaKey)
  } else {
    focusEditorFromInput(event)
  }
}

const getSearchOptions = () => ({
  isCaseSensitive: isCaseSensitive.value,
  isWholeWord: isWholeWord.value,
  isRegexp: isRegexp.value
})

const searchFn = (selectHighlight = true) => {
  searchErrorMsg.value = ''
  if (isRegexp.value) {
    try {
      const pattern = new RegExp(searchValue.value)
      if (searchValue.value && pattern.test('')) {
        searchErrorMsg.value = t('search.regexMatchEmpty', { pattern: searchValue.value })
      }
    } catch {
      searchErrorMsg.value = t('search.invalidRegex', { pattern: searchValue.value })
    }
  }
  if (searchErrorMsg.value) {
    bus.emit('searchValue', { value: '', opt: { selectHighlight: false } })
    return
  }

  bus.emit('searchValue', {
    value: searchValue.value,
    opt: {
      selectHighlight,
      ...getSearchOptions()
    }
  })
}

const debouncedSearchFn = debounce(() => searchFn(), 150)

const replace = (isSingle = true) => {
  if (readOnly.value) return
  debouncedSearchFn.flush()
  if (!canNavigate.value) return
  bus.emit('replaceValue', {
    value: replaceValue.value,
    opt: {
      isSingle,
      ...getSearchOptions()
    }
  })
}
</script>

<style scoped>
.search-bar {
  position: absolute;
  box-sizing: border-box;
  width: min(448px, calc(100% - 24px));
  padding: 6px 8px;
  top: 8px;
  right: 12px;
  border-radius: 8px;
  border: 1px solid var(--floatBorderColor);
  z-index: 999;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.11), 0 1px 4px rgba(0, 0, 0, 0.05);
  background: var(--floatBgColor);
  display: flex;
  flex-direction: row;
  align-items: flex-start;
  gap: 4px;
}
.search-bar button:disabled {
  opacity: 0.38;
  cursor: default;
}

.search-bar .left-arrow {
  width: 22px;
  height: 28px;
  border-radius: 4px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--sideBarIconColor);
}
.search-bar .left-arrow:hover {
  background: var(--floatHoverColor);
  color: var(--editorColor80);
}
.search-bar .left-arrow svg {
  height: 12px;
  width: 12px;
}
.search-bar .left-arrow .arrow-right {
  transform: rotate(-90deg);
}

.search-bar .right-controls {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.search-bar .close-search {
  flex: 0 0 24px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  color: var(--sideBarIconColor);
}
.search-bar .close-search:hover {
  background: var(--floatHoverColor);
  color: var(--editorColor80);
}
.search,
.replace {
  height: 28px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.search-bar .button {
  outline: none;
  cursor: pointer;
  box-sizing: border-box;
  height: 26px;
  width: 26px;
  text-align: center;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-weight: 500;
  border-radius: 5px;
  color: var(--sideBarIconColor);
  border: 1px solid transparent;
  background: transparent;
  transition: background-color 0.12s ease, color 0.12s ease;
  &.left {
    margin-right: 0;
  }
  &.right {
    margin-left: 0;
  }
}
.search-bar .button:hover:not(:disabled) {
  background: var(--floatHoverColor);
  color: var(--editorColor80);
}
.button.active {
  color: var(--themeColor);
}
.search-bar .button > svg {
  width: 15px;
  height: 15px;
}
.search-bar .button:active {
  opacity: 0.7;
}
.input-wrapper {
  display: flex;
  flex: 1;
  min-width: 0;
  position: relative;
  border: 1px solid var(--floatBorderColor);
  background: var(--editorBgColor);
  border-radius: 5px;
  overflow: visible;
  transition: border-color 0.15s ease;
}
.input-wrapper.error {
  border: 1px solid var(--notificationErrorBg);
  border-bottom-right-radius: 0;
  border-bottom-left-radius: 0;
}
.input-wrapper .controls {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  padding-right: 4px;
  font-size: 11px;
  color: var(--editorColor50);
  & > span.search-result {
    height: 18px;
    padding: 0 5px;
    margin-right: 2px;
    line-height: 18px;
    border-radius: 3px;
    background: var(--editorColor04);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  & > button {
    width: 22px;
    height: 22px;
    border-radius: 3px;
    &:hover {
      background: var(--floatHoverColor);
    }
    & > svg {
      width: 13px;
      height: 13px;
      fill: var(--sideBarIconColor);
      &:hover {
        fill: var(--highlightThemeColor);
      }
    }
    &.active {
      background: var(--themeColor10);
    }
    &.active svg {
      fill: var(--highlightThemeColor);
    }
  }
}

.input-wrapper .error-msg {
  position: absolute;
  top: 27px;
  width: calc(100% + 2px);
  height: 26px;
  left: -1px;
  padding: 0 8px;
  box-sizing: border-box;
  border-bottom-left-radius: 4px;
  border-bottom-right-radius: 4px;
  background: var(--notificationErrorBg);
  line-height: 26px;
  color: #ffffff;
  font-size: 12px;
  z-index: 1;
}

.input-wrapper input {
  flex: 1;
  min-width: 0;
  padding: 0 8px;
  height: 26px;
  outline: none;
  border: none;
  box-sizing: border-box;
  font-size: 13px;
  color: var(--editorColor);
  background: transparent;
}
</style>
