<template>
  <div class="tp-page export-page">
    <h4 class="tp-title">
      {{ t('preferences.categories.export') }}
    </h4>

    <div class="export-split">
      <!-- Left format list (1:1 Typora Export layout) -->
      <div class="export-nav">
        <button
          type="button"
          class="export-nav-item"
          :class="{ active: selectedFormat === 'general' }"
          @click="selectedFormat = 'general'"
        >
          通用
        </button>

        <div class="export-nav-gap" />

        <button
          v-for="item in builtInItems"
          :key="item.id"
          type="button"
          class="export-nav-item"
          :class="{ active: selectedFormat === item.id }"
          @click="selectedFormat = item.id"
        >
          {{ item.label }}
        </button>

        <div class="export-nav-gap" />

        <button
          v-for="item in extraItems"
          :key="item.id"
          type="button"
          class="export-nav-item"
          :class="{ active: selectedFormat === item.id }"
          @click="selectedFormat = item.id"
        >
          {{ item.label }}
        </button>
      </div>

      <!-- Right gray configuration panel (1:1 Typora style) -->
      <div class="export-panel">
        <template v-if="selectedFormat === 'general'">
          <div class="panel-row">
            <span class="panel-label">Pandoc 转换器</span>
            <div class="panel-value">
              <label
                id="setting-showPandocConvert"
                class="tp-check"
                :class="{ disabled: pandocDisabled }"
              >
                <input
                  type="checkbox"
                  :checked="showPandocConvert"
                  :disabled="pandocDisabled"
                  @change="setPref('showPandocConvert', ($event.target as HTMLInputElement).checked)"
                >
                <span>在「文件 → 导出」菜单中启用 Pandoc 扩展格式转换</span>
              </label>
              <div class="tp-inline">
                <span class="tp-note">状态：{{ pandocStatusText }}</span>
                <button
                  type="button"
                  class="tp-btn"
                  :disabled="isProbing"
                  @click="probePandoc"
                >
                  {{ isProbing ? '检测中…' : '重新检测' }}
                </button>
              </div>
            </div>
          </div>

          <div class="panel-row">
            <span class="panel-label">内置引擎</span>
            <div class="panel-value">
              <p class="tp-note">
                PDF、HTML、高清长图 (PNG) 以及 Word (.docx) 均已内置原生导出能力，无需安装 Pandoc 或付费订阅即可通过「文件 → 导出」直接使用。
              </p>
            </div>
          </div>
        </template>

        <template v-else-if="activeItem">
          <div class="panel-row">
            <span class="panel-label">导出引擎</span>
            <div class="panel-value">
              <input
                type="text"
                class="tp-input panel-readonly"
                :value="activeItem.engine"
                readonly
              >
            </div>
          </div>

          <div class="panel-row">
            <span class="panel-label">输出格式</span>
            <div class="panel-value">
              <input
                type="text"
                class="tp-input panel-readonly"
                :value="activeItem.ext"
                readonly
              >
            </div>
          </div>

          <div class="panel-row">
            <span class="panel-label">说明</span>
            <div class="panel-value">
              <p class="tp-note">
                {{ activeItem.desc }}
              </p>
            </div>
          </div>

          <div class="panel-row">
            <span class="panel-label">特性支持</span>
            <div class="panel-value">
              <ul class="feature-list">
                <li
                  v-for="feat in activeItem.features"
                  :key="feat"
                >
                  {{ feat }}
                </li>
              </ul>
            </div>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useI18n } from 'vue-i18n'
import { usePreferencesStore, type PreferencesState } from '@/store/preferences'
import { pandocSwitchState } from '../general/pandoc'
import type { PandocCommandInfo } from '@shared/types/pandoc'

interface ExportItem {
  id: string
  label: string
  engine: string
  ext: string
  desc: string
  features: string[]
}

const { t } = useI18n()
const store = usePreferencesStore()
const { showPandocConvert } = storeToRefs(store)

const selectedFormat = ref('pdf')
const pandocProbe = ref<PandocCommandInfo | null>(null)
const isProbing = ref(false)
const probeFailed = ref(false)

const builtInItems: ExportItem[] = [
  {
    id: 'pdf',
    label: 'PDF',
    engine: '内置 Chromium PDF 排版引擎 (Ctrl+Alt+E)',
    ext: '.pdf',
    desc: '按当前主题样式高质量导出 PDF，自动生成可点击的 H1–H6 目录书签，完整保留代码高亮、LaTeX 数学公式和流程图。',
    features: ['自动生成 PDF 书签大纲', '支持自定义纸张尺寸与横纵向', '保留页眉页脚与背景样式']
  },
  {
    id: 'html',
    label: 'HTML',
    engine: '内置 HTML 渲染导出器',
    ext: '.html',
    desc: '生成带当前主题样式的独立单文件 HTML 文档，可直接在浏览器中离线查看或发布。',
    features: ['内嵌当前主题 CSS 样式', '保留语法高亮与公式排版', '支持自定义导出标题与目录']
  },
  {
    id: 'png',
    label: 'Image',
    engine: '内置离屏高清渲染引擎',
    ext: '.png',
    desc: '按当前主题宽度自动测算整篇文档高度并导出高清长图，适合微信、知识库或移动端直接分享。',
    features: ['自动自适应长文档高度', '完整渲染表格、代码块与 Mermaid 图表', '无需外部截图工具']
  },
  {
    id: 'docx',
    label: 'Word (.docx)',
    engine: '内置原生 OOXML (.docx) 生成引擎',
    ext: '.docx',
    desc: '零外部依赖直接生成标准 Microsoft Word 文档，无需安装 Pandoc 或 Office。',
    features: [
      '保留真实 Heading 1–6 Word 导航大纲',
      '支持粗体、斜体、删除线、高亮、行内代码与超链接',
      '支持斑马纹表格、代码块阴影、引用块、本地图片与流程图自动嵌入'
    ]
  }
]

const extraItems: ExportItem[] = [
  {
    id: 'odt',
    label: 'OpenOffice',
    engine: 'Pandoc (-t odt)',
    ext: '.odt',
    desc: '通过 Pandoc 导出为 OpenDocument 文本文档（需本机安装 Pandoc 并在“通用”页开启）。',
    features: ['支持 LibreOffice / OpenOffice 编辑']
  },
  {
    id: 'rtf',
    label: 'RTF',
    engine: 'Pandoc (-t rtf)',
    ext: '.rtf',
    desc: '通过 Pandoc 导出为通用富文本格式 RTF。',
    features: ['跨平台富文本兼容']
  },
  {
    id: 'epub',
    label: 'Epub',
    engine: 'Pandoc (-t epub3)',
    ext: '.epub',
    desc: '通过 Pandoc 导出为标准 EPUB3 电子书。',
    features: ['自动生成电子书封面标题与章节目录']
  },
  {
    id: 'latex',
    label: 'LaTeX',
    engine: 'Pandoc (-t latex)',
    ext: '.tex',
    desc: '通过 Pandoc 导出为 LaTeX 源码，适合学术论文二次排版。',
    features: ['保留数学公式与引用结构']
  },
  {
    id: 'mediawiki',
    label: 'Media Wiki',
    engine: 'Pandoc (-t mediawiki)',
    ext: '.wiki',
    desc: '通过 Pandoc 导出为 MediaWiki 标记语法。',
    features: ['适用于 Wiki 知识库迁移']
  },
  {
    id: 'rst',
    label: 'reStructuredText',
    engine: 'Pandoc (-t rst)',
    ext: '.rst',
    desc: '通过 Pandoc 导出为 Sphinx / Python 文档常用的 reStructuredText 格式。',
    features: ['兼容 Sphinx 文档体系']
  },
  {
    id: 'textile',
    label: 'Textile',
    engine: 'Pandoc (-t textile)',
    ext: '.textile',
    desc: '通过 Pandoc 导出为 Textile 标记格式。',
    features: ['轻量级 Web 标记语言']
  },
  {
    id: 'opml',
    label: 'OPML',
    engine: 'Pandoc (-t opml)',
    ext: '.opml',
    desc: '通过 Pandoc 导出为大纲交换格式 OPML（可用于思维导图导入）。',
    features: ['保留文档层级大纲结构']
  }
]

const activeItem = computed(() =>
  [...builtInItems, ...extraItems].find((item) => item.id === selectedFormat.value)
)

const pandocSwitch = computed(() => pandocSwitchState(pandocProbe.value, showPandocConvert.value))
const pandocDisabled = computed(() => pandocSwitch.value.disabled)
const pandocStatusText = computed(() => {
  if (isProbing.value) return '正在检测 Pandoc…'
  if (probeFailed.value) return '检测失败'
  if (pandocProbe.value?.command) return `已检测到：${pandocProbe.value.command}`
  return '未安装 Pandoc（内置 PDF / HTML / Image / Word 仍可正常使用）'
})

const setPref = (type: keyof PreferencesState, value: unknown): void => {
  store.SET_SINGLE_PREFERENCE({ type, value })
}

const probePandoc = async (): Promise<void> => {
  if (isProbing.value) return
  isProbing.value = true
  probeFailed.value = false
  try {
    pandocProbe.value = await window.electron.ipcRenderer.invoke('mt::pandoc::command')
  } catch {
    probeFailed.value = true
    pandocProbe.value = { command: null }
  } finally {
    isProbing.value = false
  }
}

onMounted(() => {
  void probePandoc()
})
</script>

<style scoped>
.export-page {
  max-width: 920px;
}

.export-split {
  display: flex;
  align-items: flex-start;
  gap: 20px;
}

.export-nav {
  width: 148px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.export-nav-item {
  appearance: none;
  border: none;
  background: transparent;
  color: var(--tp-text);
  font-family: inherit;
  font-size: 13px;
  text-align: left;
  padding: 5px 10px;
  border-radius: 2px;
  cursor: pointer;
}

.export-nav-item:hover:not(.active) {
  background: rgba(0, 0, 0, 0.05);
}

.export-nav-item.active {
  background: var(--tp-panel-bg, #ececec);
  font-weight: 600;
}

.export-nav-gap {
  height: 12px;
}

.export-panel {
  flex: 1;
  min-width: 0;
  background: var(--tp-panel-bg, #ececec);
  border-radius: 4px;
  padding: 20px 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.panel-row {
  display: grid;
  grid-template-columns: 110px minmax(0, 1fr);
  align-items: start;
  gap: 8px 16px;
}

.panel-label {
  font-size: 13px;
  color: var(--tp-text);
  padding-top: 4px;
}

.panel-value {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.panel-readonly {
  background: rgba(255, 255, 255, 0.65);
  color: var(--tp-muted);
}

.feature-list {
  margin: 0;
  padding-left: 18px;
  font-size: 12.5px;
  color: var(--tp-text);
  line-height: 1.7;
}
</style>
