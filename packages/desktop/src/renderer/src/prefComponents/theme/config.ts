export interface ThemeDescriptor {
  name: string
}

export const themes: ReadonlyArray<ThemeDescriptor> = [
  // Typora Classic Themes
  { name: 'typora-github' },
  { name: 'typora-vue' },
  { name: 'typora-newsprint' },
  { name: 'typora-gothic' },
  { name: 'typora-pixyll' },
  { name: 'typora-night' },
  // Light Themes (alphabetical)
  { name: 'ayu-light' },
  { name: 'light' },
  { name: 'catppuccin-latte' },
  { name: 'everforest-light' },
  { name: 'graphite' },
  { name: 'gruvbox-light' },
  { name: 'rose-pine-dawn' },
  { name: 'solarized-light' },
  { name: 'tokyo-night-light' },
  { name: 'ulysses' },
  // Dark Themes (alphabetical)
  { name: 'ayu-dark' },
  { name: 'ayu-mirage' },
  { name: 'dark' },
  { name: 'catppuccin-mocha' },
  { name: 'cyberdream' },
  { name: 'dracula' },
  { name: 'everforest-dark' },
  { name: 'gruvbox-dark' },
  { name: 'horizon-dark' },
  { name: 'kanagawa' },
  { name: 'material-dark' },
  { name: 'monokai-pro' },
  { name: 'nightfox' },
  { name: 'nord' },
  { name: 'one-dark' },
  { name: 'oxocarbon-dark' },
  { name: 'palenight' },
  { name: 'rose-pine' },
  { name: 'rose-pine-moon' },
  { name: 'solarized-dark' },
  { name: 'synthwave-84' },
  { name: 'tokyo-night' },
  { name: 'tokyo-night-storm' }
]

export const typoraClassicThemes: ReadonlyArray<ThemeDescriptor> = [
  { name: 'typora-github' },
  { name: 'typora-vue' },
  { name: 'typora-newsprint' },
  { name: 'typora-gothic' },
  { name: 'typora-pixyll' },
  { name: 'typora-night' }
]

const TYPORA_THEME_LABELS: Record<string, string> = {
  'typora-github': 'GitHub',
  'typora-vue': 'Vue',
  'typora-newsprint': 'Newsprint',
  'typora-gothic': 'Gothic',
  'typora-pixyll': 'Pixyll',
  'typora-night': 'Night'
}

export const themeLabel = (name: string): string =>
  TYPORA_THEME_LABELS[name] ??
  name.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
