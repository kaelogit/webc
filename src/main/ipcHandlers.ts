import { ipcMain, app, shell, dialog } from 'electron'
import {
  deleteSpace,
  getApp,
  getApps,
  getPurchasedProxies,
  getSpaces,
  insertSpace,
  replaceAll,
  setAppLock,
  updateAppProxy,
  updateAppSettings,
  updateAppSpace,
  updateSpace,
  upsertPurchasedProxy,
  type AppRecord,
  type PurchasedProxyRecord,
  type SpaceRecord
} from './db'
import {
  closeAllAppWindows,
  deleteApp,
  installFromCatalog,
  launchApp,
  applyCatalogUpdate,
  setAppLayout,
  cloneApp,
  editApp,
  reinstallApp,
  createDesktopShortcut,
  resolveProxyLogin,
  getOpenAppIds
} from './appManager'
import { tailorFingerprintForPreset } from '../shared/deviceProfile'
import { getPreferences, setTheme as saveTheme, updatePreferences, applyLaunchAtLogin } from './preferencesManager'
import { applyThemeToAllWindows } from './themeBridge'
import { type ThemeId, normalizeThemeId } from '../shared/themes'
import type { WebCellPreferences } from '../shared/preferences'
import { resolveFingerprint, clearAppSessionData, applyPreferencesToAllSessions } from './sessionManager'
import { getPremium, setPremium, FREE_APP_LIMIT } from './licenseManager'
import { getPartitionName } from './sessionManager'
import { hashPin, verifyPin, isValidPin } from './lockManager'
import { listAvailableProxies, listProxyInventory, provisionProxy } from './proxyStoreManager'
import { PROXY_PLANS } from '../shared/proxyStore'
import { resolveRendererIconUrl } from './iconCache'
import {
  getBadgeCounts,
  refreshBackgroundAgents,
  setBadge,
  showAppNotification,
  stopAllBackgroundAgents
} from './backgroundNotificationManager'
import { parseBadgeFromTitle } from '../shared/notificationBadge'

export function registerIpcHandlers(): void {
  ipcMain.on('fingerprint:get', (event, appId: string) => {
    const appRecord = getApp(appId)
    if (!appRecord) {
      event.returnValue = null
      return
    }
    const fp = resolveFingerprint(appRecord)
    tailorFingerprintForPreset(fp, appRecord.window_preset)
    fp.screen = {
      width: appRecord.window_width,
      height: appRecord.window_height,
      colorDepth: 24
    }
    event.returnValue = fp
  })

  ipcMain.handle('fingerprint:preview', (_event, appId: string) => {
    const appRecord = getApp(appId)
    if (!appRecord) return null
    return resolveFingerprint(appRecord)
  })

  ipcMain.handle('lock:is-locked', (_event, appId: string) => {
    const appRecord = getApp(appId)
    return Boolean(appRecord?.lock_pin_hash)
  })

  ipcMain.handle('lock:set', (_event, payload: { appId: string; pin: string }) => {
    if (!isValidPin(payload.pin)) throw new Error('INVALID_PIN_FORMAT')
    setAppLock(payload.appId, hashPin(payload.pin))
    return getApp(payload.appId)
  })

  ipcMain.handle('lock:remove', (_event, appId: string) => {
    setAppLock(appId, null)
    return getApp(appId)
  })

  ipcMain.handle('lock:verify', (_event, payload: { appId: string; pin: string }) => {
    const appRecord = getApp(payload.appId)
    if (!appRecord?.lock_pin_hash) return true
    return verifyPin(payload.pin, appRecord.lock_pin_hash)
  })

  ipcMain.handle('proxy-store:plans', () =>
    PROXY_PLANS.map(({ wholesaleCost: _wholesale, ...plan }) => plan)
  )

  ipcMain.handle('proxy-store:inventory', () => listProxyInventory())

  ipcMain.handle('proxy-store:list', () => listAvailableProxies())

  ipcMain.handle(
    'proxy-store:purchase',
    (_event, payload: { planId: string; userId?: string; webshareProxyId?: string }) => {
      return provisionProxy(payload.planId, payload.userId, payload.webshareProxyId)
    }
  )

  ipcMain.handle('proxy-store:sync', (_event, proxies: PurchasedProxyRecord[]) => {
    for (const proxy of proxies) upsertPurchasedProxy(proxy)
    return getPurchasedProxies()
  })

  ipcMain.handle('apps:list', async () => {
    const apps = getApps()
    return Promise.all(
      apps.map(async (appRecord) => {
        const icon_url = await resolveRendererIconUrl(appRecord.id, appRecord.icon_url, appRecord.url)
        return icon_url ? { ...appRecord, icon_url } : appRecord
      })
    )
  })
  ipcMain.handle('apps:count', () => getApps().length)
  ipcMain.handle('apps:limit', () => FREE_APP_LIMIT)

  ipcMain.handle(
    'apps:install-catalog',
    async (
      _event,
      payload: {
        catalogId: string
        userId?: string
        spaceId?: string
        windowPreset?: 'vertical' | 'classic' | 'wide'
        windowWidth?: number
        windowHeight?: number
      }
    ) => {
      try {
        const window =
          payload.windowPreset && payload.windowWidth && payload.windowHeight
            ? {
                preset: payload.windowPreset,
                width: payload.windowWidth,
                height: payload.windowHeight
              }
            : undefined
        return await installFromCatalog({
          catalogId: payload.catalogId,
          userId: payload.userId,
          spaceId: payload.spaceId,
          window
        })
      } catch (err) {
        if (err instanceof Error) throw err
        throw new Error('INSTALL_FAILED')
      }
    }
  )

  ipcMain.handle('apps:launch', async (_event, appId: string) => {
    await launchApp(appId)
  })

  ipcMain.handle('apps:update-catalog', async (_event, appId: string) => {
    return applyCatalogUpdate(appId)
  })

  ipcMain.handle(
    'apps:set-layout',
    (_event, payload: { appId: string; preset: 'vertical' | 'classic' | 'wide'; width: number; height: number }) => {
      if (!payload?.appId) throw new Error('Invalid layout payload')
      return setAppLayout(payload.appId, {
        preset: payload.preset,
        width: payload.width,
        height: payload.height
      })
    }
  )

  ipcMain.handle('apps:clone', async (_event, appId: string) => cloneApp(appId))

  ipcMain.handle('apps:edit', (_event, payload: { appId: string; name?: string; url?: string }) => {
    return editApp(payload.appId, payload)
  })

  ipcMain.handle('apps:reinstall', async (_event, appId: string) => reinstallApp(appId))

  ipcMain.handle('apps:desktop-shortcut', (_event, appId: string) => {
    const appRecord = getApp(appId)
    if (!appRecord) throw new Error('APP_NOT_FOUND')
    return createDesktopShortcut(appRecord)
  })

  ipcMain.handle('apps:delete', async (_event, appId: string) => {
    await deleteApp(appId)
  })

  ipcMain.handle('apps:assign-space', (_event, payload: { appId: string; spaceId: string | null }) => {
    updateAppSpace(payload.appId, payload.spaceId)
    return getApps().find((a) => a.id === payload.appId)
  })

  ipcMain.handle(
    'apps:update-proxy',
    async (
      _event,
      payload: {
        id: string
        mode: 'none' | 'custom' | 'store'
        server?: string
        port?: string
        username?: string
        password?: string
        purchaseId?: string
      }
    ) => {
      updateAppProxy(payload.id, payload)
      return getApps().find((a) => a.id === payload.id)
    }
  )

  ipcMain.handle('apps:open-ids', () => getOpenAppIds())

  ipcMain.handle(
    'sync:replace',
    (_event, payload: { apps: AppRecord[]; spaces: SpaceRecord[]; purchased_proxies?: PurchasedProxyRecord[] }) => {
      if (!payload?.apps || !payload?.spaces) {
        throw new Error('Invalid sync payload')
      }
      replaceAll(payload.apps, payload.spaces, payload.purchased_proxies ?? [])
      return { apps: getApps(), spaces: getSpaces(), purchased_proxies: getPurchasedProxies() }
    }
  )

  ipcMain.handle('license:set-premium', (_event, value: boolean) => {
    setPremium(value)
    return getPremium()
  })

  ipcMain.handle('license:get-premium', () => getPremium())

  ipcMain.handle('license:get-limit', () => FREE_APP_LIMIT)

  ipcMain.handle('session:clear-local', () => {
    closeAllAppWindows()
    stopAllBackgroundAgents()
    replaceAll([], [], [])
    setPremium(false)
  })

  ipcMain.handle('shell:open-external', (_event, url: string) => {
    shell.openExternal(url)
  })

  ipcMain.handle('spaces:list', () => getSpaces())

  ipcMain.handle('spaces:create', (_event, payload: Omit<SpaceRecord, 'position'> & { position?: number }) => {
    const spaces = getSpaces()
    insertSpace({
      ...payload,
      position: payload.position ?? spaces.length
    })
    return getSpaces()
  })

  ipcMain.handle('spaces:update', (_event, payload: { id: string; name?: string; icon?: string; color?: string }) => {
    updateSpace(payload.id, payload)
    return getSpaces()
  })

  ipcMain.handle('spaces:delete', (_event, id: string) => {
    deleteSpace(id)
    return getSpaces()
  })

  ipcMain.handle('preferences:get', () => getPreferences())

  ipcMain.handle('preferences:update', (_event, updates: Partial<WebCellPreferences>) => {
    const prefs = updatePreferences(updates)
    if (updates.launchAtLogin != null) applyLaunchAtLogin(prefs.launchAtLogin)
    if (updates.spellCheck != null) {
      applyPreferencesToAllSessions(getApps().map((a) => a.id))
    }
    if (updates.theme != null) applyThemeToAllWindows(prefs.theme)
    if (updates.backgroundNotifications != null) void refreshBackgroundAgents()
    return prefs
  })

  ipcMain.handle('preferences:set-theme', (_event, theme: string) => {
    const id = normalizeThemeId(theme)
    const prefs = saveTheme(id)
    applyThemeToAllWindows(id)
    return prefs
  })

  ipcMain.handle('preferences:pick-download-folder', async () => {
    const prefs = getPreferences()
    const { canceled, filePaths } = await dialog.showOpenDialog({
      title: 'Choose download folder',
      defaultPath: prefs.downloadPath,
      properties: ['openDirectory', 'createDirectory']
    })
    if (canceled || filePaths.length === 0) return prefs
    return updatePreferences({ downloadPath: filePaths[0] })
  })

  ipcMain.handle('apps:update-settings', (_event, payload: {
    appId: string
    startup_mode?: 'restore' | 'home'
    external_link_policy?: 'new_tab' | 'external_browser'
    url?: string
    background_notify?: boolean
  }) => {
    const updated = updateAppSettings(payload.appId, payload)
    void refreshBackgroundAgents()
    return updated
  })

  ipcMain.handle('notifications:get-badges', () => getBadgeCounts())

  ipcMain.on('app-notification:intercept', (_event, payload: {
    appId?: string
    title?: string
    body?: string
    icon?: string
  }) => {
    if (!payload?.appId) return
    showAppNotification(payload.appId, {
      title: payload.title ?? '',
      body: payload.body,
      icon: payload.icon
    })
  })

  ipcMain.on('app-notification:title', (_event, payload: { appId?: string; title?: string }) => {
    if (!payload?.appId || payload.title == null) return
    setBadge(payload.appId, parseBadgeFromTitle(payload.title))
  })

  ipcMain.handle('apps:clear-storage', async (_event, payload: {
    appId: string
    scope: 'cache' | 'cookies' | 'storage' | 'all'
  }) => {
    await clearAppSessionData(payload.appId, payload.scope)
    return true
  })

  app.on('login', (event, webContents, _details, authInfo, callback) => {
    if (!authInfo.isProxy) return

    const storagePath = webContents.session.storagePath ?? ''
    const partitionSuffix = storagePath.split(/[/\\]/).pop() ?? ''
    const partition = partitionSuffix.startsWith('webcell-')
      ? `persist:${partitionSuffix}`
      : getPartitionName(partitionSuffix.replace('webcell-', ''))

    const creds = resolveProxyLogin(partition)
    if (creds?.username && creds?.password) {
      event.preventDefault()
      callback(creds.username, creds.password)
    }
  })
}

export type { AppRecord, SpaceRecord, PurchasedProxyRecord }
