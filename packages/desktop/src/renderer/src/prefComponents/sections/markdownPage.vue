<template>
  <div class="tp-page">
    <h4 class="tp-title">
      {{ t('preferences.categories.markdown') }}
    </h4>
    <p class="tp-subtitle">
      （部分选项将在重启后生效）
    </p>

    <!-- Markdown 语法偏好 -->
    <div class="tp-row">
      <div class="tp-left">
        <span class="tp-label">Markdown 语法偏好</span>
        <span class="tp-label-note">只对通过菜单栏或快捷键生成的引用和列表有效</span>
      </div>
      <div class="tp-right">
        <div class="tp-kv-row">
          <span class="tp-kv-label">标题样式</span>
          <select
            id="setting-preferHeadingStyle"
            class="tp-select"
            :value="preferHeadingStyle"
            @change="setPref('preferHeadingStyle', ($event.target as HTMLSelectElement).value)"
          >
            <option value="atx">
              atx (#)
            </option>
            <option value="setext">
              setext (=== / ---)
            </option>
          </select>
        </div>

        <div class="tp-kv-row">
          <span class="tp-kv-label">无序列表</span>
          <select
            id="setting-bulletListMarker"
            class="tp-select"
            :value="bulletListMarker"
            @change="setPref('bulletListMarker', ($event.target as HTMLSelectElement).value)"
          >
            <option value="-">
              -
            </option>
            <option value="*">
              *
            </option>
            <option value="+">
              +
            </option>
          </select>
        </div>

        <div class="tp-kv-row">
          <span class="tp-kv-label">有序列表</span>
          <select
            id="setting-orderListDelimiter"
            class="tp-select"
            :value="orderListDelimiter"
            @change="setPref('orderListDelimiter', ($event.target as HTMLSelectElement).value)"
          >
            <option value=".">
              1. … 2. … 3. …
            </option>
            <option value=")">
              1) … 2) … 3) …
            </option>
          </select>
        </div>

        <div class="tp-kv-row">
          <span class="tp-kv-label">Front Matter 风格</span>
          <select
            id="setting-frontmatterType"
            class="tp-select"
            :value="frontmatterType"
            @change="setPref('frontmatterType', ($event.target as HTMLSelectElement).value)"
          >
            <option value="-">
              YAML (---)
            </option>
            <option value="+">
              TOML (+++)
            </option>
            <option value=";">
              JSON (;;;)
            </option>
            <option value="{">
              JSON ({})
            </option>
          </select>
        </div>

        <label
          id="setting-preferLooseListItem"
          class="tp-check"
        >
          <input
            type="checkbox"
            :checked="preferLooseListItem"
            @change="setPref('preferLooseListItem', ($event.target as HTMLInputElement).checked)"
          >
          <span>优先使用松散列表项</span>
        </label>
      </div>
    </div>

    <!-- Markdown 扩展语法 -->
    <div class="tp-row">
      <div class="tp-left">
        <span class="tp-label">Markdown 扩展语法</span>
      </div>
      <div class="tp-right">
        <label
          id="setting-texMathDollars"
          class="tp-check"
        >
          <input
            type="checkbox"
            :checked="texMathDollars"
            @change="setPref('texMathDollars', ($event.target as HTMLInputElement).checked)"
          >
          <span>内联公式</span>
          <span class="tp-check-example">（例：$\LaTeX$）</span>
        </label>

        <label
          id="setting-superSubScript"
          class="tp-check"
        >
          <input
            type="checkbox"
            :checked="superSubScript"
            @change="setPref('superSubScript', ($event.target as HTMLInputElement).checked)"
          >
          <span>上标与下标</span>
          <span class="tp-check-example">（例：H~2~O / X^2^）</span>
        </label>

        <label
          id="setting-highlightSyntax"
          class="tp-check"
        >
          <input
            type="checkbox"
            :checked="highlightSyntax"
            @change="setPref('highlightSyntax', ($event.target as HTMLInputElement).checked)"
          >
          <span>高亮</span>
          <span class="tp-check-example">（例：==key==）</span>
        </label>

        <label
          id="setting-footnote"
          class="tp-check"
        >
          <input
            type="checkbox"
            :checked="footnote"
            @change="setPref('footnote', ($event.target as HTMLInputElement).checked)"
          >
          <span>脚注</span>
          <span class="tp-check-example">（例：[^1]）</span>
        </label>

        <label
          id="setting-githubAlerts"
          class="tp-check"
        >
          <input
            type="checkbox"
            :checked="githubAlerts"
            @change="setPref('githubAlerts', ($event.target as HTMLInputElement).checked)"
          >
          <span>GitHub 风格警报框</span>
        </label>

        <div class="tp-inline-between">
          <label class="tp-check">
            <input
              type="checkbox"
              checked
              disabled
            >
            <span>图表（序列图、流程图、PlantUML 和 Mermaid 图）</span>
          </label>
          <button
            id="setting-diagrams"
            type="button"
            class="tp-btn"
            @click="diagramDialogOpen = true"
          >
            图表选项
          </button>
        </div>
      </div>
    </div>

    <!-- 代码块 -->
    <div class="tp-row">
      <div class="tp-left">
        <span class="tp-label">代码块</span>
      </div>
      <div class="tp-right">
        <label
          id="setting-codeBlockLineNumbers"
          class="tp-check"
        >
          <input
            type="checkbox"
            :checked="codeBlockLineNumbers"
            @change="setPref('codeBlockLineNumbers', ($event.target as HTMLInputElement).checked)"
          >
          <span>显示行号</span>
        </label>

        <label
          id="setting-wrapCodeBlocks"
          class="tp-check"
        >
          <input
            type="checkbox"
            :checked="wrapCodeBlocks"
            @change="setPref('wrapCodeBlocks', ($event.target as HTMLInputElement).checked)"
          >
          <span>代码块自动换行</span>
        </label>

        <label
          id="setting-trimUnnecessaryCodeBlockEmptyLines"
          class="tp-check"
        >
          <input
            type="checkbox"
            :checked="trimUnnecessaryCodeBlockEmptyLines"
            @change="setPref('trimUnnecessaryCodeBlockEmptyLines', ($event.target as HTMLInputElement).checked)"
          >
          <span>自动移除代码块首尾多余空行</span>
        </label>

        <div class="tp-kv-row">
          <span class="tp-kv-label">代码缩进</span>
          <select
            class="tp-select"
            :value="tabSize"
            @change="setPref('tabSize', Number(($event.target as HTMLSelectElement).value))"
          >
            <option :value="2">
              2
            </option>
            <option :value="4">
              4
            </option>
          </select>
        </div>
      </div>
    </div>

    <!-- 公式 -->
    <div class="tp-row">
      <div class="tp-left">
        <span class="tp-label">公式</span>
      </div>
      <div class="tp-right">
        <label
          id="setting-texMathSingleBackslash"
          class="tp-check"
        >
          <input
            type="checkbox"
            :checked="texMathSingleBackslash"
            @change="onToggleBackslashMath(($event.target as HTMLInputElement).checked)"
          >
          <span>LaTeX Math Delimiter \( \) \[ \]</span>
        </label>

        <label
          id="setting-texMathGfm"
          class="tp-check"
        >
          <input
            type="checkbox"
            :checked="texMathGfm"
            @change="setPref('texMathGfm', ($event.target as HTMLInputElement).checked)"
          >
          <span>Code Block Math (```math 代码块)</span>
        </label>

        <button
          type="button"
          class="tp-btn"
          @click="enableAllMath"
        >
          开启内联公式和代码块公式
        </button>
      </div>
    </div>

    <!-- 空格与换行 / 兼容性 -->
    <div class="tp-row">
      <div class="tp-left">
        <span class="tp-label">空格与换行</span>
      </div>
      <div class="tp-right">
        <label
          id="setting-isHtmlEnabled"
          class="tp-check"
        >
          <input
            type="checkbox"
            :checked="isHtmlEnabled"
            @change="setPref('isHtmlEnabled', ($event.target as HTMLInputElement).checked)"
          >
          <span>启用内联 HTML 渲染（支持 &lt;br/&gt; 等标签）</span>
        </label>

        <label
          id="setting-cjkEmphasis"
          class="tp-check"
        >
          <input
            type="checkbox"
            :checked="cjkEmphasis"
            @change="setPref('cjkEmphasis', ($event.target as HTMLInputElement).checked)"
          >
          <span>优化中文标点附近的粗体 / 斜体解析</span>
        </label>

        <label
          id="setting-softNewlineAsSpace"
          class="tp-check"
        >
          <input
            type="checkbox"
            :checked="softNewlineAsSpace"
            @change="setPref('softNewlineAsSpace', ($event.target as HTMLInputElement).checked)"
          >
          <span>将单个换行渲染为空格</span>
        </label>
      </div>
    </div>

    <!-- 图表选项对话框 -->
    <el-dialog
      v-model="diagramDialogOpen"
      title="图表选项"
      width="500px"
      align-center
      append-to-body
      destroy-on-close
    >
      <div class="diagram-dialog-body">
        <div class="tp-kv-row">
          <span class="tp-kv-label">Mermaid 浅色主题</span>
          <select
            id="setting-mermaidLightTheme"
            class="tp-select"
            :value="mermaidLightTheme"
            @change="setPref('mermaidLightTheme', ($event.target as HTMLSelectElement).value)"
          >
            <option value="default">
              默认
            </option>
            <option value="forest">
              Forest
            </option>
            <option value="neutral">
              Neutral
            </option>
            <option value="base">
              Base
            </option>
          </select>
        </div>

        <div class="tp-kv-row">
          <span class="tp-kv-label">Mermaid 深色主题</span>
          <select
            id="setting-mermaidDarkTheme"
            class="tp-select"
            :value="mermaidDarkTheme"
            @change="setPref('mermaidDarkTheme', ($event.target as HTMLSelectElement).value)"
          >
            <option value="dark">
              Dark
            </option>
            <option value="default">
              默认
            </option>
            <option value="forest">
              Forest
            </option>
            <option value="neutral">
              Neutral
            </option>
          </select>
        </div>

        <div class="tp-kv-row">
          <span class="tp-kv-label">时序图主题</span>
          <select
            id="setting-sequenceTheme"
            class="tp-select"
            :value="sequenceTheme"
            @change="setPref('sequenceTheme', ($event.target as HTMLSelectElement).value)"
          >
            <option value="hand">
              手绘风格 (Hand)
            </option>
            <option value="simple">
              简洁风格 (Simple)
            </option>
          </select>
        </div>

        <div class="tp-kv-row">
          <span class="tp-kv-label">PlantUML 服务器</span>
          <input
            id="setting-plantumlServer"
            type="text"
            class="tp-input"
            :value="plantumlServer"
            @change="onPlantumlServerChange($event.target as HTMLInputElement)"
          >
        </div>
      </div>
      <template #footer>
        <el-button @click="diagramDialogOpen = false">
          {{ t('common.ok') }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useI18n } from 'vue-i18n'
import { usePreferencesStore, type PreferencesState } from '@/store/preferences'

const { t } = useI18n()
const store = usePreferencesStore()
const diagramDialogOpen = ref(false)

const {
  preferHeadingStyle,
  bulletListMarker,
  orderListDelimiter,
  frontmatterType,
  preferLooseListItem,
  texMathDollars,
  superSubScript,
  highlightSyntax,
  footnote,
  githubAlerts,
  codeBlockLineNumbers,
  wrapCodeBlocks,
  trimUnnecessaryCodeBlockEmptyLines,
  tabSize,
  texMathSingleBackslash,
  texMathGfm,
  isHtmlEnabled,
  cjkEmphasis,
  softNewlineAsSpace,
  mermaidLightTheme,
  mermaidDarkTheme,
  sequenceTheme,
  plantumlServer
} = storeToRefs(store)

const setPref = (type: keyof PreferencesState, value: unknown): void => {
  store.SET_SINGLE_PREFERENCE({ type, value })
}

const onToggleBackslashMath = (checked: boolean): void => {
  setPref('texMathSingleBackslash', checked)
  setPref('texMathDoubleBackslash', checked)
}

const onPlantumlServerChange = (inputEl: HTMLInputElement): void => {
  const value = inputEl.value.trim()
  if (/^(https?:\/\/|$)/.test(value)) {
    setPref('plantumlServer', value)
  } else {
    inputEl.value = plantumlServer.value
  }
}

const enableAllMath = (): void => {
  setPref('texMathDollars', true)
  setPref('texMathGfm', true)
  setPref('texMathSingleBackslash', true)
  setPref('texMathDoubleBackslash', true)
}
</script>

<style scoped>
.diagram-dialog-body {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
</style>
