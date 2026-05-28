export type ThemeId =
  | 'midnight'
  | 'obsidian'
  | 'light'
  | 'paper'
  | 'snow'
  | 'sand'
  | 'sky'
  | 'lavender'
  | 'mint'
  | 'ocean'
  | 'forest'
  | 'rose'
  | 'sunset'

export type ThemeMode = 'light' | 'dark'

export interface ThemeOption {
  id: ThemeId
  label: string
  description: string
  mode: ThemeMode
  swatch: string
  preview: [string, string, string]
}

export const LIGHT_THEME_IDS: ThemeId[] = ['light', 'paper', 'snow', 'sand', 'sky', 'lavender', 'mint']

export const DARK_THEME_IDS: ThemeId[] = ['midnight', 'obsidian', 'ocean', 'forest', 'rose', 'sunset']

export const THEMES: ThemeOption[] = [
  {
    id: 'light',
    label: 'Classic',
    description: 'Clean white with indigo accent',
    mode: 'light',
    swatch: '#4f46e5',
    preview: ['#fafafa', '#ffffff', '#4f46e5']
  },
  {
    id: 'paper',
    label: 'Paper',
    description: 'Warm cream — easy on the eyes',
    mode: 'light',
    swatch: '#b45309',
    preview: ['#faf9f5', '#ffffff', '#b45309']
  },
  {
    id: 'snow',
    label: 'Snow',
    description: 'Cool crisp white with blue accent',
    mode: 'light',
    swatch: '#2563eb',
    preview: ['#f8fafc', '#ffffff', '#2563eb']
  },
  {
    id: 'sand',
    label: 'Sand',
    description: 'Soft stone beige',
    mode: 'light',
    swatch: '#d97706',
    preview: ['#f5f3ee', '#fafaf9', '#d97706']
  },
  {
    id: 'sky',
    label: 'Sky',
    description: 'Light blue wash',
    mode: 'light',
    swatch: '#0284c7',
    preview: ['#f0f9ff', '#ffffff', '#0284c7']
  },
  {
    id: 'lavender',
    label: 'Lavender',
    description: 'Soft purple tint',
    mode: 'light',
    swatch: '#7c3aed',
    preview: ['#faf5ff', '#ffffff', '#7c3aed']
  },
  {
    id: 'mint',
    label: 'Mint',
    description: 'Fresh light green',
    mode: 'light',
    swatch: '#16a34a',
    preview: ['#f0fdf4', '#ffffff', '#16a34a']
  },
  {
    id: 'midnight',
    label: 'Midnight',
    description: 'Default dark with indigo accent',
    mode: 'dark',
    swatch: '#6366f1',
    preview: ['#09090b', '#131318', '#6366f1']
  },
  {
    id: 'obsidian',
    label: 'Obsidian',
    description: 'Pure black, minimal',
    mode: 'dark',
    swatch: '#a1a1aa',
    preview: ['#000000', '#0a0a0a', '#fafafa']
  },
  {
    id: 'ocean',
    label: 'Ocean',
    description: 'Deep blue tones',
    mode: 'dark',
    swatch: '#0ea5e9',
    preview: ['#0c1222', '#111827', '#0ea5e9']
  },
  {
    id: 'forest',
    label: 'Forest',
    description: 'Dark green accent',
    mode: 'dark',
    swatch: '#22c55e',
    preview: ['#0a120e', '#111a14', '#22c55e']
  },
  {
    id: 'rose',
    label: 'Rose',
    description: 'Soft pink accent',
    mode: 'dark',
    swatch: '#f472b6',
    preview: ['#120a10', '#1a1116', '#f472b6']
  },
  {
    id: 'sunset',
    label: 'Sunset',
    description: 'Warm orange accent',
    mode: 'dark',
    swatch: '#fb923c',
    preview: ['#120c08', '#1a1410', '#fb923c']
  }
]

export const DEFAULT_THEME: ThemeId = 'midnight'

export function getTheme(id: ThemeId): ThemeOption {
  return THEMES.find((t) => t.id === id) ?? THEMES.find((t) => t.id === 'midnight')!
}

export function isLightTheme(id: ThemeId | string): boolean {
  return LIGHT_THEME_IDS.includes(id as ThemeId)
}

export function normalizeThemeId(raw: string | undefined | null): ThemeId {
  if (raw && THEMES.some((t) => t.id === raw)) return raw as ThemeId
  return DEFAULT_THEME
}

/** Main window background per theme (Electron BrowserWindow) */
export const THEME_BACKGROUNDS: Record<ThemeId, string> = {
  midnight: '#09090b',
  obsidian: '#000000',
  light: '#fafafa',
  paper: '#faf9f5',
  snow: '#f8fafc',
  sand: '#f5f3ee',
  sky: '#f0f9ff',
  lavender: '#faf5ff',
  mint: '#f0fdf4',
  ocean: '#0c1222',
  forest: '#0a120e',
  rose: '#120a10',
  sunset: '#120c08'
}
