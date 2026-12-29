<template>
  <div class="tp-page">
    <h4 class="tp-title">
      {{ t('preferences.categories.editor') }}
    </h4>
    <p class="tp-subtitle">
      （一些选项需要重启后生效）
    </p>

    <!-- 默认缩进 -->
    <div class="tp-row">
      <div class="tp-left">
        <span class="tp-label">默认缩进</span>
        <span class="tp-label-note">只对通过菜单栏或快捷键生成的引用和列表有效</span>
      </div>
      <div class="tp-right">
        <div class="indent-layout">
          <div class="indent-controls">
            <select
              id="setting-tabSize"
              class="tp-select tp-select-sm"
              :value="String(tabSize)"
              @change="onTabSizeChange(($event.target as HTMLSelectElement).value)"
            >
              <option value="2">
                2
              </option>
              <option value="4">
                4
              </option>
              <option value="tab">
                Tab
              </option>
            </select>
            <label
              id="setting-listIndentation"
              class="tp-check"
            >
              <input
                type="checkbox"
                :checked="String(listIndentation) === 'dfm'"
                @change="setPref('listIndentation', ($event.target as HTMLInputElement).checked ? 'dfm' : 1)"
              >
              <span>对齐缩进</span>
            </label>
          </div>
          <pre class="tp-preview-box">{{ indentPreview }}</pre>
        </div>
      </div>
    </div>

    <!-- 使用成对的符号 -->
    <div class="tp-row">
      <div class="tp-left">
        <span class="tp-label">使用成对的符号</span>
      </div>
      <div class="tp-right">
        <label
          id="setting-autoPairBracket"
          class="tp-check"
        >
          <input
            type="checkbox"
            :checked="autoPairBracket && autoPairQuote"
            @change="onPairBracketQuote(($event.target as HTMLInputElement).checked)"
          >
          <span>匹配括号和引号</span>
        </label>

        <label
          id="setting-autoPairMarkdownSyntax"
          class="tp-check"
        >
          <input
            type="checkbox"
            :checked="autoPairMarkdownSyntax"
            @change="setPref('autoPairMarkdownSyntax', ($event.target as HTMLInputElement).checked)"
          >
          <span>匹配 Markdown 字符</span>
        </label>
      </div>
    </div>

    <!-- 书写行为 -->
    <div class="tp-row">
      <div class="tp-left">
        <span class="tp-label">书写辅助</span>
      </div>
      <div class="tp-right">
        <label
          id="setting-autoCheck"
          class="tp-check"
        >
          <input
            type="checkbox"
            :checked="autoCheck"
            @change="setPref('autoCheck', ($event.target as HTMLInputElement).checked)"
          >
          <span>自动勾选相关联的任务列表项</span>
        </label>

        <label
          id="setting-hideQuickInsertHint"
          class="tp-check"
        >
          <input
            type="checkbox"
            :checked="hideQuickInsertHint"
            @change="setPref('hideQuickInsertHint', ($event.target as HTMLInputElement).checked)"
          >
          <span>隐藏段落左侧“输入 @ 快速插入”提示</span>
        </label>

        <label
          id="setting-hideLinkPopup"
          class="tp-check"
        >
          <input
            type="checkbox"
            :checked="hideLinkPopup"
            @change="setPref('hideLinkPopup', ($event.target as HTMLInputElement).checked)"
          >
          <span>光标停留在链接上时隐藏弹出提示</span>
        </label>
      </div>
    </div>

    <!-- 默认换行符 -->
    <div class="tp-row">
      <div class="tp-left">
        <div class="tp-left-head">
          <span class="tp-label">默认换行符</span>
          <span class="tp-label-note">新文件的默认换行符</span>
        </div>
      </div>
      <div class="tp-right">
        <div
          id="setting-endOfLine"
          class="tp-radio-group"
        >
          <label class="tp-radio">
            <input
              type="radio"
              name="endOfLine"
              value="lf"
              :checked="endOfLine === 'lf' || (!isWindows && endOfLine === 'default')"
              @change="setPref('endOfLine', 'lf')"
            >
            <span>LF (Unix Style)</span>
          </label>
          <label class="tp-radio">
            <input
              type="radio"
              name="endOfLine"
              value="crlf"
              :checked="endOfLine === 'crlf' || (isWindows && endOfLine === 'default')"
              @change="setPref('endOfLine', 'crlf')"
            >
            <span>CRLF (Windows Style)</span>
          </label>
        </div>

        <label
          id="setting-autoNormalizeLineEndings"
          class="tp-check"
        >
          <input
            type="checkbox"
            :checked="autoNormalizeLineEndings"
            @change="setPref('autoNormalizeLineEndings', ($event.target as HTMLInputElement).checked)"
          >
          <span>打开混合换行文件时自动规范化为 LF</span>
        </label>
      </div>
    </div>

    <!-- 拼写检查 -->
    <div class="tp-row">
      <div class="tp-left">
        <div class="tp-left-head">
          <span class="tp-label">拼写检查</span>
          <span class="tp-label-note">（默认的拼写检查选项）</span>
        </div>
      </div>
      <div class="tp-right">
        <select
          id="setting-spellcheckerEnabled"
          class="tp-select"
          :value="spellModeValue"
          @change="onSpellModeChange(($event.target as HTMLSelectElement).value)"
        >
          <option value="off">
            不使用拼写检查
          </option>
          <option
            v-for="lang in availableLanguages"
            :key="lang"
            :value="lang"
          >
            {{ lang }}
          </option>
        </select>

        <label
          v-if="spellcheckerEnabled"
          id="setting-spellcheckerNoUnderline"
          class="tp-check"
        >
          <input
            type="checkbox"
            :checked="spellcheckerNoUnderline"
            @change="setPref('spellcheckerNoUnderline', ($event.target as HTMLInputElement).checked)"
          >
          <span>隐藏拼写错误红色波浪线</span>
        </label>
      </div>
    </div>

    <!-- 文字方向 -->
    <div class="tp-row">
      <div class="tp-left">
        <span class="tp-label">文字方向</span>
      </div>
      <div class="tp-right">
        <div
          id="setting-textDirection"
          class="tp-radio-group"
        >
          <label class="tp-radio">
            <input
              type="radio"
              name="textDirection"
              value="ltr"
              :checked="textDirection === 'ltr'"
              @change="setPref('textDirection', 'ltr')"
            >
            <span>从左到右 (LTR)</span>
          </label>
          <label class="tp-radio">
            <input
              type="radio"
              name="textDirection"
              value="rtl"
              :checked="textDirection === 'rtl'"
              @change="setPref('textDirection', 'rtl')"
            >
            <span>从右到左 (RTL)</span>
          </label>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useI18n } from 'vue-i18n'
import { usePreferencesStore, type PreferencesState } from '@/store/preferences'
import { isWindows } from '@/util'

const { t } = useI18n()
const store = usePreferencesStore()
const {
  tabSize,
  listIndentation,
  autoPairBracket,
  autoPairQuote,
  autoPairMarkdownSyntax,
  autoCheck,
  hideQuickInsertHint,
  hideLinkPopup,
  endOfLine,
  autoNormalizeLineEndings,
  spellcheckerEnabled,
  spellcheckerNoUnderline,
  spellcheckerLanguage,
  textDirection
} = storeToRefs(store)

const availableLanguages = ref<string[]>(['en-US'])

const indentPreview = computed(() => {
  const pad = ' '.repeat(Math.max(1, Number(tabSize.value) || 2))
  const subPad = String(listIndentation.value) === 'dfm' ? '   ' : pad
  return `> Quote\n- List item\n${pad}1. sub-bullet\n${pad}${subPad}line2`
})

const spellModeValue = computed(() =>
  spellcheckerEnabled.value ? (spellcheckerLanguage.value || 'en-US') : 'off'
)

const setPref = (type: keyof PreferencesState, value: unknown): void => {
  store.SET_SINGLE_PREFERENCE({ type, value })
}

const onTabSizeChange = (raw: string): void => {
  setPref('tabSize', raw === 'tab' ? 'tab' : Number(raw))
}

const onPairBracketQuote = (checked: boolean): void => {
  setPref('autoPairBracket', checked)
  setPref('autoPairQuote', checked)
}

const onSpellModeChange = (value: string): void => {
  if (value === 'off') {
    setPref('spellcheckerEnabled', false)
  } else {
    setPref('spellcheckerEnabled', true)
    setPref('spellcheckerLanguage', value)
  }
}

onMounted(async () => {
  try {
    const langs = await window.electron.ipcRenderer.invoke('mt::spellchecker-get-available-dictionaries')
    if (Array.isArray(langs) && langs.length > 0) {
      availableLanguages.value = langs
    }
  } catch {
    // Fallback to en-US
  }
})
</script>

<style scoped>
.indent-layout {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
  max-width: 440px;
}

.indent-controls {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
</style>
