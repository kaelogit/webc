import { create } from 'zustand'
import { DEFAULT_THEME, normalizeThemeId, isLightTheme, type ThemeId } from '@shared/themes'

function applyTheme(theme: ThemeId): void {
  document.documentElement.setAttribute('data-theme', theme)
  document.documentElement.setAttribute('data-theme-mode', isLightTheme(theme) ? 'light' : 'dark')
  document.body?.removeAttribute('data-theme')
  document.documentElement.style.colorScheme = isLightTheme(theme) ? 'light' : 'dark'
}

interface ThemeState {
  theme: ThemeId
  loaded: boolean
  init: () => Promise<void>
  setTheme: (theme: ThemeId) => Promise<void>
}

export const useThemeStore = create<ThemeState>((set) => ({
  theme: DEFAULT_THEME,
  loaded: false,

  init: async () => {
    const prefs = await window.webcell.preferences.get()
    const theme = normalizeThemeId(prefs.theme)
    applyTheme(theme)
    set({ theme, loaded: true })

    window.webcell.preferences.onThemeChanged((t) => {
      applyTheme(t as ThemeId)
      set({ theme: t as ThemeId })
    })
  },

  setTheme: async (theme) => {
    applyTheme(theme)
    set({ theme })
    await window.webcell.preferences.setTheme(theme)
  }
}))
