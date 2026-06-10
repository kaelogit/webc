import { create } from 'zustand'
import type { AppRecord } from '../env'
import type { WindowConfig } from '@shared/windowPresets'
import { useAuthStore } from './authStore'
import { useSubscriptionStore } from './subscriptionStore'
import {
  pushAppToCloud,
  deleteAppFromCloud,
  pullFromCloud,
  syncAllToCloud,
  pushSpaceToCloud,
  deleteSpaceFromCloud
} from '../lib/sync'
import { getWebcell, mergeById } from '../lib/webcell'

interface AppState {
  apps: AppRecord[]
  loading: boolean
  appLimit: number
  isPremium: boolean
  pendingUnlockAppId: string | null
  pendingLayoutAppId: string | null
  fetchApps: (opts?: { silent?: boolean }) => Promise<void>
  installFromCatalog: (catalogId: string, spaceId?: string | null, window?: WindowConfig) => Promise<AppRecord>
  requestOpen: (id: string) => Promise<void>
  confirmLayoutAndOpen: (id: string, window: WindowConfig) => Promise<void>
  launchApp: (id: string) => Promise<void>
  unlockAndLaunch: (id: string, pin: string) => Promise<void>
  clearPendingUnlock: () => void
  clearPendingLayout: () => void
  deleteApp: (id: string) => Promise<void>
  assignSpace: (appId: string, spaceId: string | null) => Promise<void>
  updateProxy: (config: {
    id: string
    mode: 'none' | 'custom' | 'store'
    server?: string
    port?: string
    username?: string
    password?: string
    purchaseId?: string
  }) => Promise<void>
  updateSettings: (payload: {
    appId: string
    startup_mode?: 'restore' | 'home'
    external_link_policy?: 'new_tab' | 'external_browser'
    url?: string
    background_notify?: boolean
  }) => Promise<void>
  updateFromCatalog: (appId: string) => Promise<AppRecord>
  setAppLayout: (appId: string, window: WindowConfig) => Promise<AppRecord>
  cloneApp: (appId: string) => Promise<AppRecord>
  editApp: (appId: string, updates: { name?: string; url?: string }) => Promise<AppRecord>
  reinstallApp: (appId: string) => Promise<AppRecord>
  createDesktopShortcut: (appId: string) => Promise<string>
  syncWithCloud: () => Promise<void>
}

export const useAppStore = create<AppState>((set, get) => ({
  apps: [],
  loading: false,
  appLimit: 5,
  isPremium: false,
  pendingUnlockAppId: null,
  pendingLayoutAppId: null,

  fetchApps: async (opts) => {
    const silent = opts?.silent ?? get().apps.length > 0
    if (!silent) set({ loading: true })
    const isPremium = useSubscriptionStore.getState().isPremium
    const api = getWebcell()
    const [apps, appLimit] = await Promise.all([api.apps.list(), api.license.getLimit()])
    set({ apps, appLimit, isPremium, loading: false })
  },

  installFromCatalog: async (catalogId, spaceId, window) => {
    const userId = useAuthStore.getState().user?.id
    const api = getWebcell()
    const app = await api.apps.installCatalog({
      catalogId,
      userId,
      spaceId: spaceId ?? undefined,
      windowPreset: window?.preset,
      windowWidth: window?.width,
      windowHeight: window?.height
    })
    await pushAppToCloud(app)
    await get().fetchApps()
    return app
  },

  requestOpen: async (id) => {
    const app = get().apps.find((a) => a.id === id)
    const api = getWebcell()
    const locked = await api.lock.isLocked(id)
    if (locked) {
      set({ pendingUnlockAppId: id })
      return
    }
    // Only ask display mode if never configured (not again after install picked Vertical)
    if (app && !app.layout_configured) {
      set({ pendingLayoutAppId: id })
      return
    }
    await get().launchApp(id)
  },

  confirmLayoutAndOpen: async (id, windowConfig) => {
    await get().setAppLayout(id, windowConfig)
    set({ pendingLayoutAppId: null })
    await get().launchApp(id)
  },

  launchApp: async (id) => {
    await getWebcell().apps.launch(id)
    const now = new Date().toISOString()
    set((state) => ({
      apps: state.apps.map((a) => (a.id === id ? { ...a, last_opened: now } : a))
    }))
  },

  unlockAndLaunch: async (id, pin) => {
    const valid = await getWebcell().lock.verify({ appId: id, pin })
    if (!valid) throw new Error('INVALID_PIN')
    set({ pendingUnlockAppId: null })
    const app = get().apps.find((a) => a.id === id)
    if (app && !app.layout_configured) {
      set({ pendingLayoutAppId: id })
      return
    }
    await get().launchApp(id)
  },

  clearPendingUnlock: () => set({ pendingUnlockAppId: null }),
  clearPendingLayout: () => set({ pendingLayoutAppId: null }),

  deleteApp: async (id) => {
    await getWebcell().apps.delete(id)
    await deleteAppFromCloud(id)
    await get().fetchApps()
  },

  assignSpace: async (appId, spaceId) => {
    const updated = await getWebcell().apps.assignSpace({ appId, spaceId })
    if (updated) await pushAppToCloud(updated)
    await get().fetchApps()
  },

  updateProxy: async (config) => {
    const updated = await getWebcell().apps.updateProxy(config)
    if (updated) await pushAppToCloud(updated)
    await get().fetchApps()
  },

  updateSettings: async (payload) => {
    const updated = await getWebcell().apps.updateSettings(payload)
    if (updated) await pushAppToCloud(updated)
    await get().fetchApps()
  },

  updateFromCatalog: async (appId) => {
    const updated = await getWebcell().apps.updateFromCatalog(appId)
    try {
      await pushAppToCloud(updated)
    } catch (err) {
      console.warn('Cloud sync after update failed:', err)
    }
    await get().fetchApps()
    return updated
  },

  setAppLayout: async (appId, windowConfig) => {
    const updated = await getWebcell().apps.setLayout({
      appId,
      preset: windowConfig.preset,
      width: windowConfig.width,
      height: windowConfig.height
    })
    await pushAppToCloud(updated)
    await get().fetchApps()
    return updated
  },

  cloneApp: async (appId) => {
    const cloned = await getWebcell().apps.clone(appId)
    await pushAppToCloud(cloned)
    await get().fetchApps()
    return cloned
  },

  editApp: async (appId, updates) => {
    const updated = await getWebcell().apps.edit({ appId, ...updates })
    await pushAppToCloud(updated)
    await get().fetchApps()
    return updated
  },

  reinstallApp: async (appId) => {
    const updated = await getWebcell().apps.reinstall(appId)
    await pushAppToCloud(updated)
    await get().fetchApps()
    return updated
  },

  createDesktopShortcut: async (appId) => {
    return getWebcell().apps.createDesktopShortcut(appId)
  },

  syncWithCloud: async () => {
    const api = getWebcell()
    const cloud = await pullFromCloud()
    if (!cloud) return

    const localApps = await api.apps.list()
    const localSpaces = await api.spaces.list()
    const localProxies = await api.proxyStore.list()

    const apps = mergeById(localApps, cloud.apps ?? [])
    const spaces = mergeById(localSpaces, cloud.spaces ?? [])
    const purchased_proxies = mergeById(localProxies, cloud.purchased_proxies ?? [])

    await api.sync.replace({ apps, spaces, purchased_proxies })
    await syncAllToCloud(apps, spaces, purchased_proxies)

    await get().fetchApps()
  }
}))

useSubscriptionStore.subscribe((state) => {
  useAppStore.setState({ isPremium: state.isPremium })
})
