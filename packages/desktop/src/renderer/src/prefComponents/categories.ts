import {
  Setting, Brush, Edit, FolderOpened, Document, Picture, Operation, Upload
} from '@element-plus/icons-vue'

export const preferenceCategories = [
  { id: 'files', icon: FolderOpened },
  { id: 'editor', icon: Edit },
  { id: 'images', icon: Picture },
  { id: 'markdown', icon: Document },
  { id: 'export', icon: Upload },
  { id: 'appearance', icon: Brush },
  { id: 'general', icon: Setting },
  { id: 'keybindings', icon: Operation }
] as const
export type PreferenceCategoryId = (typeof preferenceCategories)[number]['id']

export const generalGroups: Partial<Record<PreferenceCategoryId, readonly string[]>> = {
  files: ['save', 'recovery'],
  export: ['pandoc'],
  appearance: ['windowAppearance'],
  general: ['language', 'opening', 'windowOpening', 'navigation']
}
export const editorGroups: Partial<Record<PreferenceCategoryId, readonly string[]>> = {
  files: ['files'],
  editor: ['writing', 'code'],
  appearance: ['typography']
}
