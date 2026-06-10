import { session, Session, dialog, BrowserWindow, session as electronSession } from 'electron'
import { join } from 'path'
import { TRACKER_BLOCK_PATTERNS } from '../shared/trackers'
import type { AppRecord } from './db'
import type { FingerprintProfile } from '../shared/fingerprint'
import { getOrCreateFingerprint, parseFingerprint, serializeFingerprint } from './fingerprintManager'
import { saveFingerprint } from './db'
import { getProxyForApp } from './proxyStoreManager'
import { getPreferences } from './preferencesManager'
import { getUserAgentForPreset, isVerticalPreset } from '../shared/deviceProfile'

const configuredSessions = new WeakSet<Session>()
const downloadHandlersAttached = new WeakSet<Session>()

function resolveProxyConfig(app: AppRecord): {
  server: string
  port: string
  username?: string
  password?: string
} | null {
  if (app.proxy_mode === 'custom' && app.proxy_server && app.proxy_port) {
    return {
      server: app.proxy_server,
      port: app.proxy_port,
      username: app.proxy_username ?? undefined,
      password: app.proxy_password ?? undefined
    }
  }

  if (app.proxy_mode === 'store' && app.proxy_purchase_id) {
    const purchased = getProxyForApp(app.proxy_purchase_id)
    if (purchased) {
      return {
        server: purchased.server,
        port: purchased.port,
        username: purchased.username,
        password: purchased.password
      }
    }
  }

  return null
}

function buildProxyRules(app: AppRecord): string | null {
  const config = resolveProxyConfig(app)
  if (!config) return null
  return `http=${config.server}:${config.port};https=${config.server}:${config.port}`
}

function ensureTrackerBlocking(appSession: Session): void {
  if (configuredSessions.has(appSession)) return
  configuredSessions.add(appSession)

  appSession.webRequest.onBeforeRequest({ urls: TRACKER_BLOCK_PATTERNS }, (_details, callback) => {
    callback({ cancel: true })
  })
}

export function resolveFingerprint(appRecord: AppRecord): FingerprintProfile {
  const existing = parseFingerprint(appRecord.fingerprint_profile)
  if (existing) return existing

  const profile = getOrCreateFingerprint(appRecord.id, null)
  saveFingerprint(appRecord.id, serializeFingerprint(profile))
  return profile
}

export async function configureAppSession(
  appRecord: AppRecord,
  fingerprint: FingerprintProfile
): Promise<Session> {
  const appSession = session.fromPartition(`persist:webcell-${appRecord.id}`, { cache: true })

  const proxyRules = buildProxyRules(appRecord)
  if (proxyRules) {
    await appSession.setProxy({ proxyRules })
  } else {
    await appSession.setProxy({ mode: 'direct' })
  }

  // Use Chromium's real UA on desktop so Client Hints match. Mobile preset keeps a phone UA for layout.
  if (isVerticalPreset(appRecord.window_preset)) {
    appSession.setUserAgent(getUserAgentForPreset('vertical'))
  } else {
    appSession.setUserAgent(electronSession.defaultSession.getUserAgent())
  }
  ensureTrackerBlocking(appSession)
  applySessionPreferences(appSession)

  appSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    if (permission === 'notifications' && getPreferences().backgroundNotifications) {
      callback(true)
      return
    }
    if (
      permission === 'media' ||
      permission === 'geolocation' ||
      permission === 'notifications' ||
      permission === 'midi' ||
      permission === 'pointerLock'
    ) {
      callback(false)
      return
    }
    callback(true)
  })

  appSession.setPermissionCheckHandler((_webContents, permission) => {
    if (permission === 'notifications' && getPreferences().backgroundNotifications) return true
    if (permission === 'media' || permission === 'geolocation') return false
    return true
  })

  return appSession
}

export function getPartitionName(appId: string): string {
  return `persist:webcell-${appId}`
}

/** Clear cached files so catalog update / reinstall loads fresh content */
export async function clearAppSessionCache(appId: string): Promise<void> {
  const appSession = session.fromPartition(getPartitionName(appId))
  await appSession.clearCache()
}

export async function clearAppSessionData(
  appId: string,
  scope: 'cache' | 'cookies' | 'storage' | 'all'
): Promise<void> {
  const appSession = session.fromPartition(getPartitionName(appId))
  if (scope === 'cache' || scope === 'all') {
    await appSession.clearCache()
  }
  if (scope === 'cookies' || scope === 'all') {
    await appSession.clearStorageData({ storages: ['cookies'] })
  }
  if (scope === 'storage' || scope === 'all') {
    await appSession.clearStorageData({
      storages: ['localstorage', 'indexdb', 'serviceworkers', 'cachestorage', 'filesystem']
    })
  }
}

export function applySessionPreferences(appSession: Session): void {
  const prefs = getPreferences()
  appSession.setSpellCheckerEnabled(prefs.spellCheck)
  attachDownloadHandler(appSession)
}

export function applyPreferencesToAllSessions(appIds: string[]): void {
  const prefs = getPreferences()
  for (const appId of appIds) {
    const appSession = session.fromPartition(getPartitionName(appId))
    appSession.setSpellCheckerEnabled(prefs.spellCheck)
    attachDownloadHandler(appSession)
  }
}

function attachDownloadHandler(appSession: Session): void {
  if (downloadHandlersAttached.has(appSession)) return
  downloadHandlersAttached.add(appSession)

  appSession.on('will-download', (event, item, webContents) => {
    const prefs = getPreferences()
    if (!prefs.askDownloadLocation) {
      item.setSavePath(join(prefs.downloadPath, item.getFilename()))
      return
    }

    event.preventDefault()
    const win = BrowserWindow.fromWebContents(webContents)
    void dialog
      .showSaveDialog(win ?? undefined, {
        defaultPath: join(prefs.downloadPath, item.getFilename())
      })
      .then(({ canceled, filePath }) => {
        if (canceled || !filePath) {
          item.cancel()
          return
        }
        item.setSavePath(filePath)
        item.resume()
      })
  })
}

export function getProxyCredentials(app: AppRecord): { username?: string; password?: string } | null {
  const config = resolveProxyConfig(app)
  if (!config?.username && !config?.password) return null
  return { username: config.username, password: config.password }
}
