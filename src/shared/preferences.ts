import { DEFAULT_THEME, normalizeThemeId, type ThemeId } from './themes'

export type SearchEngine = 'google' | 'duckduckgo' | 'bing'
export type AppStartupMode = 'restore' | 'home'
export type ExternalLinkPolicy = 'new_tab' | 'external_browser'

export interface WebCellPreferences {
  theme: ThemeId
  spellCheck: boolean
  searchEngine: SearchEngine
  downloadPath: string
  askDownloadLocation: boolean
  launchAtLogin: boolean
  autoSync: boolean
  sidebarCollapsed: boolean
  onboardingCompleted: boolean
  backgroundNotifications: boolean
}

export const SEARCH_ENGINES: { id: SearchEngine; label: string }[] = [
  { id: 'google', label: 'Google' },
  { id: 'duckduckgo', label: 'DuckDuckGo' },
  { id: 'bing', label: 'Bing' }
]

export function defaultPreferences(downloadPath = ''): WebCellPreferences {
  return {
    theme: DEFAULT_THEME,
    spellCheck: true,
    searchEngine: 'google',
    downloadPath,
    askDownloadLocation: false,
    launchAtLogin: false,
    autoSync: true,
    sidebarCollapsed: false,
    onboardingCompleted: false,
    backgroundNotifications: true
  }
}

export function searchUrl(query: string, engine: SearchEngine): string {
  const q = encodeURIComponent(query)
  switch (engine) {
    case 'duckduckgo':
      return `https://duckduckgo.com/?q=${q}`
    case 'bing':
      return `https://www.bing.com/search?q=${q}`
    default:
      return `https://www.google.com/search?q=${q}`
  }
}

export function normalizePreferences(raw: Partial<WebCellPreferences>, downloadPath: string): WebCellPreferences {
  const defaults = defaultPreferences(downloadPath)
  return {
    ...defaults,
    ...raw,
    theme: normalizeThemeId(raw.theme),
    downloadPath: raw.downloadPath?.trim() ? raw.downloadPath : defaults.downloadPath || downloadPath,
    sidebarCollapsed: raw.sidebarCollapsed ?? defaults.sidebarCollapsed,
    onboardingCompleted: raw.onboardingCompleted ?? defaults.onboardingCompleted,
    backgroundNotifications: raw.backgroundNotifications ?? defaults.backgroundNotifications
  }
}
