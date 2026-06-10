import { contextBridge, ipcRenderer } from 'electron'
import type { WebCellPreferences } from '../shared/preferences'

export type ProxyMode = 'none' | 'custom' | 'store'

export interface AppRecord {
  id: string
  name: string
  url: string
  icon_url: string | null
  catalog_id: string | null
  catalog_revision: number | null
  space_id: string | null
  user_id: string | null
  proxy_mode: ProxyMode
  proxy_server: string | null
  proxy_port: string | null
  proxy_username: string | null
  proxy_password: string | null
  proxy_purchase_id: string | null
  lock_pin_hash: string | null
  fingerprint_profile: string | null
  window_preset: 'vertical' | 'classic' | 'wide'
  window_width: number
  window_height: number
  layout_configured: boolean
  startup_mode: 'restore' | 'home'
  external_link_policy: 'new_tab' | 'external_browser'
  instance_number: number
  last_opened: string | null
  created_at: string
  background_notify: boolean
}

export interface SpaceRecord {
  id: string
  name: string
  icon: string
  color: string
  position: number
}

export interface PurchasedProxyRecord {
  id: string
  user_id: string | null
  plan_id: string
  webshare_proxy_id: string | null
  label: string
  server: string
  port: string
  username: string
  password: string
  country: string
  type: 'residential' | 'datacenter'
  status: 'active' | 'expired'
  retail_price?: number | null
  expires_at: string | null
  created_at: string
}

export interface ProxyListing {
  id: string
  planId: string
  type: 'residential' | 'datacenter'
  country: string
  countryName: string
  city: string | null
  maskedAddress: string
  price: number
  bandwidth: string
}

export interface ProxyPlan {
  id: string
  name: string
  description: string
  price: number
  accessDays: number
  type: 'residential' | 'datacenter'
  country: string
  bandwidth: string
}

export interface FingerprintProfile {
  userAgent: string
  platform: string
  language: string
  languages: string[]
  timezone: string
  screen: { width: number; height: number; colorDepth: number }
  hardwareConcurrency: number
  deviceMemory: number
  webglVendor: string
  webglRenderer: string
  canvasNoise: number
  audioNoise: number
}

export interface ProxyConfig {
  id: string
  mode: ProxyMode
  server?: string
  port?: string
  username?: string
  password?: string
  purchaseId?: string
}

const api = {
  apps: {
    list: (): Promise<AppRecord[]> => ipcRenderer.invoke('apps:list'),
    count: (): Promise<number> => ipcRenderer.invoke('apps:count'),
    limit: (): Promise<number> => ipcRenderer.invoke('apps:limit'),
    installCatalog: (payload: {
      catalogId: string
      userId?: string
      spaceId?: string
      windowPreset?: 'vertical' | 'classic' | 'wide'
      windowWidth?: number
      windowHeight?: number
    }): Promise<AppRecord> => ipcRenderer.invoke('apps:install-catalog', payload),
    launch: (appId: string): Promise<void> => ipcRenderer.invoke('apps:launch', appId),
    setLayout: (payload: {
      appId: string
      preset: 'vertical' | 'classic' | 'wide'
      width: number
      height: number
    }): Promise<AppRecord> => ipcRenderer.invoke('apps:set-layout', payload),
    updateFromCatalog: (appId: string): Promise<AppRecord> => ipcRenderer.invoke('apps:update-catalog', appId),
    clone: (appId: string): Promise<AppRecord> => ipcRenderer.invoke('apps:clone', appId),
    edit: (payload: { appId: string; name?: string; url?: string }): Promise<AppRecord> =>
      ipcRenderer.invoke('apps:edit', payload),
    reinstall: (appId: string): Promise<AppRecord> => ipcRenderer.invoke('apps:reinstall', appId),
    createDesktopShortcut: (appId: string): Promise<string> => ipcRenderer.invoke('apps:desktop-shortcut', appId),
    delete: (appId: string): Promise<void> => ipcRenderer.invoke('apps:delete', appId),
    assignSpace: (payload: { appId: string; spaceId: string | null }): Promise<AppRecord | undefined> =>
      ipcRenderer.invoke('apps:assign-space', payload),
    updateProxy: (config: ProxyConfig): Promise<AppRecord | undefined> =>
      ipcRenderer.invoke('apps:update-proxy', config),
    updateSettings: (payload: {
      appId: string
      startup_mode?: 'restore' | 'home'
      external_link_policy?: 'new_tab' | 'external_browser'
      url?: string
      background_notify?: boolean
    }): Promise<AppRecord | undefined> => ipcRenderer.invoke('apps:update-settings', payload),
    clearStorage: (payload: {
      appId: string
      scope: 'cache' | 'cookies' | 'storage' | 'all'
    }): Promise<boolean> => ipcRenderer.invoke('apps:clear-storage', payload),
    openIds: (): Promise<string[]> => ipcRenderer.invoke('apps:open-ids')
  },
  spaces: {
    list: (): Promise<SpaceRecord[]> => ipcRenderer.invoke('spaces:list'),
    create: (payload: { id: string; name: string; icon?: string; color?: string }): Promise<SpaceRecord[]> =>
      ipcRenderer.invoke('spaces:create', payload),
    update: (payload: { id: string; name?: string; icon?: string; color?: string }): Promise<SpaceRecord[]> =>
      ipcRenderer.invoke('spaces:update', payload),
    delete: (id: string): Promise<SpaceRecord[]> => ipcRenderer.invoke('spaces:delete', id)
  },
  lock: {
    isLocked: (appId: string): Promise<boolean> => ipcRenderer.invoke('lock:is-locked', appId),
    set: (payload: { appId: string; pin: string }): Promise<AppRecord | undefined> =>
      ipcRenderer.invoke('lock:set', payload),
    remove: (appId: string): Promise<AppRecord | undefined> => ipcRenderer.invoke('lock:remove', appId),
    verify: (payload: { appId: string; pin: string }): Promise<boolean> =>
      ipcRenderer.invoke('lock:verify', payload)
  },
  proxyStore: {
    plans: (): Promise<ProxyPlan[]> => ipcRenderer.invoke('proxy-store:plans'),
    inventory: (): Promise<ProxyListing[]> => ipcRenderer.invoke('proxy-store:inventory'),
    list: (): Promise<PurchasedProxyRecord[]> => ipcRenderer.invoke('proxy-store:list'),
    purchase: (payload: {
      planId: string
      userId?: string
      webshareProxyId?: string
    }): Promise<PurchasedProxyRecord> => ipcRenderer.invoke('proxy-store:purchase', payload),
    sync: (proxies: PurchasedProxyRecord[]): Promise<PurchasedProxyRecord[]> =>
      ipcRenderer.invoke('proxy-store:sync', proxies)
  },
  fingerprint: {
    preview: (appId: string): Promise<FingerprintProfile | null> => ipcRenderer.invoke('fingerprint:preview', appId)
  },
  sync: {
    replace: (payload: {
      apps: AppRecord[]
      spaces: SpaceRecord[]
      purchased_proxies?: PurchasedProxyRecord[]
    }): Promise<{ apps: AppRecord[]; spaces: SpaceRecord[]; purchased_proxies: PurchasedProxyRecord[] }> =>
      ipcRenderer.invoke('sync:replace', payload)
  },
  license: {
    setPremium: (value: boolean): Promise<boolean> => ipcRenderer.invoke('license:set-premium', value),
    getPremium: (): Promise<boolean> => ipcRenderer.invoke('license:get-premium'),
    getLimit: (): Promise<number> => ipcRenderer.invoke('license:get-limit')
  },
  session: {
    clearLocal: (): Promise<void> => ipcRenderer.invoke('session:clear-local')
  },
  shell: {
    openExternal: (url: string): Promise<void> => ipcRenderer.invoke('shell:open-external', url)
  },
  preferences: {
    get: (): Promise<WebCellPreferences> => ipcRenderer.invoke('preferences:get'),
    update: (updates: Partial<WebCellPreferences>): Promise<WebCellPreferences> =>
      ipcRenderer.invoke('preferences:update', updates),
    setTheme: (theme: string): Promise<WebCellPreferences> => ipcRenderer.invoke('preferences:set-theme', theme),
    pickDownloadFolder: (): Promise<WebCellPreferences> => ipcRenderer.invoke('preferences:pick-download-folder'),
    onThemeChanged: (callback: (theme: string) => void): (() => void) => {
      const handler = (_: Electron.IpcRendererEvent, theme: string) => callback(theme)
      ipcRenderer.on('theme:changed', handler)
      return () => ipcRenderer.removeListener('theme:changed', handler)
    }
  },
  notifications: {
    getBadges: (): Promise<Record<string, number>> => ipcRenderer.invoke('notifications:get-badges'),
    onBadgesChanged: (callback: (badges: Record<string, number>) => void): (() => void) => {
      const handler = (_: Electron.IpcRendererEvent, badges: Record<string, number>) => callback(badges)
      ipcRenderer.on('notifications:badges-changed', handler)
      return () => ipcRenderer.removeListener('notifications:badges-changed', handler)
    }
  },
  app: {
    getVersion: (): Promise<string> => ipcRenderer.invoke('app:get-version')
  },
  updates: {
    getState: (): Promise<{
      phase: string
      channel: 'direct' | 'store'
      currentVersion: string
      latestVersion?: string
      percent?: number
      error?: string
    }> => ipcRenderer.invoke('updates:get-state'),
    check: () => ipcRenderer.invoke('updates:check'),
    download: () => ipcRenderer.invoke('updates:download'),
    install: (): Promise<void> => ipcRenderer.invoke('updates:install'),
    onState: (
      callback: (state: {
        phase: string
        channel: 'direct' | 'store'
        currentVersion: string
        latestVersion?: string
        percent?: number
        error?: string
      }) => void
    ): (() => void) => {
      const handler = (_: Electron.IpcRendererEvent, state: unknown) => callback(state as never)
      ipcRenderer.on('updates:state', handler)
      return () => ipcRenderer.removeListener('updates:state', handler)
    }
  }
}

contextBridge.exposeInMainWorld('webcell', api)

export type WebcellApi = typeof api
