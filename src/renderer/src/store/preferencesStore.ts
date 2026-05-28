import { create } from 'zustand'
import type { WebCellPreferences } from '@shared/preferences'

interface PreferencesState {
  prefs: WebCellPreferences | null
  loaded: boolean
  load: () => Promise<void>
  update: (updates: Partial<WebCellPreferences>) => Promise<WebCellPreferences>
  pickDownloadFolder: () => Promise<WebCellPreferences>
}

export const usePreferencesStore = create<PreferencesState>((set) => ({
  prefs: null,
  loaded: false,

  load: async () => {
    const prefs = await window.webcell.preferences.get()
    set({ prefs, loaded: true })
  },

  update: async (updates) => {
    const prefs = await window.webcell.preferences.update(updates)
    set({ prefs })
    return prefs
  },

  pickDownloadFolder: async () => {
    const prefs = await window.webcell.preferences.pickDownloadFolder()
    set({ prefs })
    return prefs
  }
}))
