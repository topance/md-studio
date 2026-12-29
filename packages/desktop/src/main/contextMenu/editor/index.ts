import { Menu, MenuItem, type BrowserWindow, type MenuItemConstructorOptions } from 'electron'
import {
  getCUT,
  getCOPY,
  getPASTE,
  getCopyAsRich,
  getCopyAsHtml,
  getPasteAsPlainText,
  getLookUp,
  SEPARATOR,
  getInsertBefore,
  getInsertAfter
} from './menuItems'
import * as paragraphActions from '../../menu/actions/paragraph'
import * as formatActions from '../../menu/actions/format'
import * as editActions from '../../menu/actions/edit'
import spellcheckMenuBuilder from './spellcheck'
import { t } from '../../i18n'
import { isOsx } from '../../config'

interface ContextMenuParams {
  isEditable: boolean
  hasImageContents?: boolean
  selectionText: string
  inputFieldType?: string
  editFlags: {
    canCut: boolean
    canCopy: boolean
    canPaste: boolean
    canEditRichly: boolean
  }
  misspelledWord?: string
  dictionarySuggestions?: string[]
  x: number
  y: number
}

type ContextMenuEvent = {
  preventDefault?: () => void
  readonly defaultPrevented?: boolean
}

const cleanLabel = (label: string): string =>
  label.replace(/\s*\(&[A-Za-z0-9]\)/g, '').replace(/&([^&])/g, '$1')

const buildTyporaParagraphSubmenu = (win: BrowserWindow): MenuItemConstructorOptions[] => [
  { label: t('menu.paragraph.heading1'), click: () => paragraphActions.heading1(win) },
  { label: t('menu.paragraph.heading2'), click: () => paragraphActions.heading2(win) },
  { label: t('menu.paragraph.heading3'), click: () => paragraphActions.heading3(win) },
  { label: t('menu.paragraph.heading4'), click: () => paragraphActions.heading4(win) },
  { label: t('menu.paragraph.heading5'), click: () => paragraphActions.heading5(win) },
  { label: t('menu.paragraph.heading6'), click: () => paragraphActions.heading6(win) },
  SEPARATOR,
  { label: t('menu.paragraph.paragraph'), click: () => paragraphActions.paragraph(win) },
  { label: t('menu.paragraph.quoteBlock'), click: () => paragraphActions.quoteBlock(win) },
  SEPARATOR,
  { label: t('menu.paragraph.orderedList'), click: () => paragraphActions.orderedList(win) },
  { label: t('menu.paragraph.bulletList'), click: () => paragraphActions.bulletList(win) },
  { label: t('menu.paragraph.taskList'), click: () => paragraphActions.taskList(win) }
]

const buildTyporaFormatSubmenu = (win: BrowserWindow): MenuItemConstructorOptions[] => [
  { label: t('menu.format.bold'), click: () => formatActions.strong(win) },
  { label: t('menu.format.italic'), click: () => formatActions.emphasis(win) },
  { label: t('menu.format.underline'), click: () => formatActions.underline(win) },
  { label: t('menu.format.strikethrough'), click: () => formatActions.strikethrough(win) },
  { label: t('menu.format.highlight'), click: () => formatActions.highlight(win) },
  SEPARATOR,
  { label: t('menu.format.inlineCode'), click: () => formatActions.inlineCode(win) },
  { label: t('menu.format.inlineMath'), click: () => formatActions.inlineMath(win) },
  { label: t('menu.format.hyperlink'), click: () => formatActions.hyperlink(win) },
  SEPARATOR,
  { label: t('menu.format.clearFormat'), click: () => formatActions.clearFormat(win) }
]

const buildTyporaInsertSubmenu = (win: BrowserWindow): MenuItemConstructorOptions[] => [
  { label: t('menu.paragraph.table'), click: () => paragraphActions.table(win) },
  { label: t('menu.paragraph.codeFences'), click: () => paragraphActions.codeFence(win) },
  { label: t('menu.paragraph.mathBlock'), click: () => paragraphActions.mathFormula(win) },
  { label: t('menu.paragraph.tableOfContents'), click: () => paragraphActions.tableOfContents(win) },
  { label: t('menu.format.image'), click: () => formatActions.image(win) },
  { label: t('menu.paragraph.horizontalRule'), click: () => paragraphActions.horizontalLine(win) },
  SEPARATOR,
  {
    label: t('menu.paragraph.diagrams'),
    submenu: [
      { label: t('menu.paragraph.diagramMermaid'), click: () => paragraphActions.diagram(win, 'mermaid-flowchart') },
      { label: t('menu.paragraph.diagramMermaidSequence'), click: () => paragraphActions.diagram(win, 'mermaid-sequence') },
      { label: t('menu.paragraph.diagramMermaidGantt'), click: () => paragraphActions.diagram(win, 'mermaid-gantt') },
      { label: t('menu.paragraph.diagramMermaidMindmap'), click: () => paragraphActions.diagram(win, 'mermaid-mindmap') },
      { label: t('menu.paragraph.diagramMermaidClass'), click: () => paragraphActions.diagram(win, 'mermaid-class') },
      { label: t('menu.paragraph.diagramMermaidPie'), click: () => paragraphActions.diagram(win, 'mermaid-pie') },
      { label: t('menu.paragraph.diagramMermaidEr'), click: () => paragraphActions.diagram(win, 'mermaid-er') },
      SEPARATOR,
      { label: t('menu.paragraph.diagramFlowchart'), click: () => paragraphActions.diagram(win, 'flowchart') },
      { label: t('menu.paragraph.diagramSequence'), click: () => paragraphActions.diagram(win, 'sequence') },
      { label: t('menu.paragraph.diagramPlantuml'), click: () => paragraphActions.diagram(win, 'plantuml') }
    ]
  }
]

const isInsideEditor = (params: ContextMenuParams): boolean => {
  const { isEditable, editFlags, inputFieldType } = params
  return isEditable && !inputFieldType && !!editFlags.canEditRichly
}

export const showEditorContextMenu = (
  win: BrowserWindow,
  event: ContextMenuEvent,
  params: ContextMenuParams,
  isSpellcheckerEnabled: boolean
): void => {
  const {
    isEditable,
    hasImageContents,
    selectionText,
    editFlags,
    misspelledWord,
    dictionarySuggestions
  } = params

  if (isInsideEditor(params) && !hasImageContents) {
    const hasText = selectionText.trim().length > 0
    const canCopy = hasText && editFlags.canCut && editFlags.canCopy
    const isMisspelled = isEditable && !!selectionText && !!misspelledWord

    const menu = new Menu()
    if (isOsx && hasText) {
      menu.append(new MenuItem(getLookUp(selectionText)))
      menu.append(new MenuItem(SEPARATOR))
    }

    if (isSpellcheckerEnabled) {
      const spellingSubmenu = spellcheckMenuBuilder(
        isMisspelled,
        misspelledWord,
        dictionarySuggestions
      )
      menu.append(
        new MenuItem({
          label: t('contextMenu.spelling'),
          submenu: spellingSubmenu as Electron.MenuItemConstructorOptions[]
        })
      )
      menu.append(new MenuItem(SEPARATOR))
    }

    const clipboardItems: MenuItemConstructorOptions[] = [
      getCUT(),
      getCOPY(),
      getPASTE(),
      SEPARATOR,
      getCopyAsRich(),
      getCopyAsHtml(),
      getPasteAsPlainText()
    ]
    const copyItemIds = new Set([
      'cutMenuItem',
      'copyMenuItem',
      'copyAsHtmlMenuItem',
      'copyAsRichMenuItem'
    ])
    clipboardItems.forEach((item) => {
      if (item.id && copyItemIds.has(item.id)) {
        item.enabled = canCopy
      }
      menu.append(new MenuItem(item))
    })

    // 1:1 Typora rich Markdown submenus directly in the editor context menu
    menu.append(new MenuItem(SEPARATOR))
    menu.append(
      new MenuItem({
        label: cleanLabel(t('menu.paragraph.title')),
        submenu: buildTyporaParagraphSubmenu(win)
      })
    )
    menu.append(
      new MenuItem({
        label: cleanLabel(t('menu.format.format')),
        submenu: buildTyporaFormatSubmenu(win)
      })
    )
    menu.append(
      new MenuItem({
        label: t('menu.paragraph.diagrams').includes('图')
          ? '插入'
          : t('menu.paragraph.diagrams').includes('圖')
            ? '插入'
            : 'Insert',
        submenu: buildTyporaInsertSubmenu(win)
      })
    )
    menu.append(new MenuItem(SEPARATOR))
    menu.append(new MenuItem(getInsertBefore()))
    menu.append(new MenuItem(getInsertAfter()))
    menu.append(
      new MenuItem({
        label: t('menu.edit.duplicate'),
        click: () => editActions.editorDuplicate(win)
      })
    )
    menu.append(
      new MenuItem({
        label: t('menu.edit.deleteParagraph'),
        click: () => editActions.editorDeleteParagraph(win)
      })
    )

    // eslint-disable-next-line @typescript-eslint/no-unused-expressions
    event
    menu.popup({ window: win, x: params.x, y: params.y })
  }
}
