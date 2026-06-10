import { BrowserWindow, app, nativeImage, shell } from 'electron'
import { execSync } from 'child_process'
import { dirname, join } from 'path'
import { v4 as uuid } from 'uuid'
import { getCatalogApp, resolveCatalogUrl } from '../shared/catalog'
import { tailorFingerprintForPreset, isVerticalPreset } from '../shared/deviceProfile'
import { defaultWindowConfig, type WindowConfig, type WindowPreset } from '../shared/windowPresets'
import {
  deleteApp as removeAppFromDb,
  getApp,
  getAppCount,
  getApps,
  getInstanceCount,
  insertApp,
  markLayoutConfigured,
  updateAppFromCatalog as saveCatalogUpdate,
  updateAppLayout,
  updateAppMeta,
  saveFingerprint,
  updateLastOpened,
  type AppRecord
} from './db'
import { generateFingerprintProfile, serializeFingerprint } from './fingerprintManager'
import { getPremium, FREE_APP_LIMIT } from './licenseManager'
import {
  configureAppSession,
  getPartitionName,
  getProxyCredentials,
  resolveFingerprint,
  clearAppSessionCache
} from './sessionManager'
import { applyWindowsTaskbarIdentity, appUserModelId, cacheAppIcon, clearAppIconCache, getCachedPngPath, resolveCachedAppIcon } from './iconCache'

const openWindows = new Map<string, BrowserWindow>()
const proxyCredentials = new Map<string, { username?: string; password?: string }>()

export function registerProxyCredentials(
  appId: string,
  creds: { username?: string; password?: string } | null
): void {
  const partition = getPartitionName(appId)
  if (creds) proxyCredentials.set(partition, creds)
  else proxyCredentials.delete(partition)
}

export function resolveProxyLogin(partition: string): { username?: string; password?: string } | undefined {
  return proxyCredentials.get(partition)
}

function assertCanInstall(): void {
  const isPremium = getPremium()
  const count = getAppCount()
  if (!isPremium && count >= FREE_APP_LIMIT) {
    throw new Error('FREE_LIMIT_REACHED')
  }
}

function closeAppWindow(appId: string): void {
  const win = openWindows.get(appId)
  if (win && !win.isDestroyed()) win.close()
}

function applyFingerprintForLayout(appRecord: AppRecord, preset: WindowPreset): string {
  const fingerprint = tailorFingerprintForPreset(
    generateFingerprintProfile(appRecord.id),
    preset
  )
  fingerprint.screen = {
    width: appRecord.window_width,
    height: appRecord.window_height,
    colorDepth: 24
  }
  const serialized = serializeFingerprint(fingerprint)
  saveFingerprint(appRecord.id, serialized)
  return serialized
}

export async function installFromCatalog(input: {
  catalogId: string
  userId?: string | null
  spaceId?: string | null
  window?: WindowConfig
}): Promise<AppRecord> {
  assertCanInstall()

  const catalogApp = getCatalogApp(input.catalogId)
  if (!catalogApp) throw new Error('CATALOG_APP_NOT_FOUND')

  const windowConfig = input.window ?? defaultWindowConfig()
  const appId = uuid()
  const instanceNumber = getInstanceCount(catalogApp.id) + 1
  const displayName = instanceNumber > 1 ? `${catalogApp.name} (${instanceNumber})` : catalogApp.name
  const appUrl = resolveCatalogUrl(catalogApp, windowConfig.preset)

  insertApp({
    id: appId,
    name: displayName,
    url: appUrl,
    catalogId: catalogApp.id,
    iconUrl: catalogApp.icon,
    userId: input.userId ?? null,
    spaceId: input.spaceId ?? null,
    instanceNumber,
    windowPreset: windowConfig.preset,
    windowWidth: windowConfig.width,
    windowHeight: windowConfig.height,
    catalogRevision: catalogApp.revision,
    layoutConfigured: true
  })

  const record = getApp(appId)
  if (!record) throw new Error('Failed to create app')
  applyFingerprintForLayout(record, windowConfig.preset)
  void import('./backgroundNotificationManager').then(({ startBackgroundAgent }) => startBackgroundAgent(record))
  return getApp(appId)!
}

export function setAppLayout(appId: string, config: WindowConfig): AppRecord {
  const appRecord = getApp(appId)
  if (!appRecord) throw new Error('APP_NOT_FOUND')

  let url = appRecord.url
  if (appRecord.catalog_id) {
    const catalogApp = getCatalogApp(appRecord.catalog_id)
    if (catalogApp) url = resolveCatalogUrl(catalogApp, config.preset)
  }

  const updated = updateAppLayout(appId, {
    preset: config.preset,
    width: config.width,
    height: config.height,
    url
  })
  if (!updated) throw new Error('APP_NOT_FOUND')

  applyFingerprintForLayout(updated, config.preset)
  markLayoutConfigured(appId)
  return getApp(appId)!
}

export async function applyCatalogUpdate(appId: string): Promise<AppRecord> {
  const appRecord = getApp(appId)
  if (!appRecord?.catalog_id) throw new Error('NOT_CATALOG_APP')

  const catalogApp = getCatalogApp(appRecord.catalog_id)
  if (!catalogApp) throw new Error('CATALOG_APP_NOT_FOUND')

  closeAppWindow(appId)
  await clearAppSessionCache(appId)
  clearAppIconCache(appId)

  const url = resolveCatalogUrl(catalogApp, appRecord.window_preset)
  const updated = saveCatalogUpdate(appId, {
    url,
    iconUrl: catalogApp.icon,
    catalogRevision: catalogApp.revision
  })
  if (!updated) throw new Error('APP_NOT_FOUND')

  await cacheAppIcon(appId, catalogApp.icon, url)
  applyFingerprintForLayout(updated, appRecord.window_preset)
  return getApp(appId)!
}

export async function reinstallApp(appId: string): Promise<AppRecord> {
  closeAppWindow(appId)
  await clearAppSessionCache(appId)

  const appRecord = getApp(appId)
  if (!appRecord) throw new Error('APP_NOT_FOUND')

  if (appRecord.catalog_id) {
    return applyCatalogUpdate(appId)
  }

  applyFingerprintForLayout(appRecord, appRecord.window_preset)
  return getApp(appId)!
}

export async function cloneApp(appId: string): Promise<AppRecord> {
  assertCanInstall()

  const source = getApp(appId)
  if (!source) throw new Error('APP_NOT_FOUND')

  const windowConfig: WindowConfig = {
    preset: source.window_preset,
    width: source.window_width,
    height: source.window_height
  }

  // Fresh install of the same catalog app — no shared session, proxy, lock, or fingerprint.
  if (source.catalog_id) {
    return installFromCatalog({
      catalogId: source.catalog_id,
      userId: source.user_id,
      spaceId: source.space_id,
      window: windowConfig
    })
  }

  const newId = uuid()
  const baseName = source.name.replace(/ \(\d+\)$/, '')
  const instanceNumber =
    getApps().filter((a) => a.url === source.url && a.catalog_id == null).length + 1
  const displayName = `${baseName} (${instanceNumber})`

  insertApp({
    id: newId,
    name: displayName,
    url: source.url,
    iconUrl: source.icon_url,
    userId: source.user_id,
    spaceId: source.space_id,
    instanceNumber,
    windowPreset: windowConfig.preset,
    windowWidth: windowConfig.width,
    windowHeight: windowConfig.height,
    layoutConfigured: true
  })

  const record = getApp(newId)!
  applyFingerprintForLayout(record, windowConfig.preset)
  return getApp(newId)!
}

export function editApp(appId: string, updates: { name?: string; url?: string }): AppRecord {
  const updated = updateAppMeta(appId, updates)
  if (!updated) throw new Error('APP_NOT_FOUND')
  return updated
}

export function createDesktopShortcut(appRecord: AppRecord): string {
  if (!app.isPackaged) {
    throw new Error('Desktop shortcuts work after you install WebCell (npm run dist:win). Dev mode cannot pin apps.')
  }

  const desktop = app.getPath('desktop')
  const shortcutPath = join(desktop, `${appRecord.name}.lnk`)
  const exe = process.execPath
  const args = `--launch-app=${appRecord.id}`
  const workDir = dirname(exe)
  const appId = appUserModelId(appRecord.id)
  const iconPath = resolveCachedAppIcon(appRecord.id)

  if (process.platform === 'win32') {
    const ps = [
      '$s = New-Object -COM WScript.Shell',
      `$sc = $s.CreateShortcut('${shortcutPath.replace(/'/g, "''")}')`,
      `$sc.TargetPath = '${exe.replace(/'/g, "''")}'`,
      `$sc.Arguments = '${args}'`,
      `$sc.WorkingDirectory = '${workDir.replace(/'/g, "''")}'`,
      `$sc.Description = 'WebCell — ${appRecord.name.replace(/'/g, "''")}'`,
      ...(iconPath
        ? [`$sc.IconLocation = '${iconPath.replace(/'/g, "''")},0'`]
        : []),
      '$sc.Save()'
    ].join('; ')
    execSync(`powershell -NoProfile -Command "${ps}"`, { stdio: 'pipe' })
    void appId
    return shortcutPath
  }

  shell.openPath(desktop)
  throw new Error('Desktop shortcuts are supported on Windows. Open your desktop folder to pin manually.')
}

export async function launchApp(appId: string): Promise<void> {
  const existing = openWindows.get(appId)
  if (existing && !existing.isDestroyed()) {
    existing.focus()
    return
  }

  const appRecord = getApp(appId)
  if (!appRecord) throw new Error('APP_NOT_FOUND')

  const bg = await import('./backgroundNotificationManager')
  bg.stopBackgroundAgent(appId)
  bg.clearBadge(appId)

  const fingerprint = resolveFingerprint(appRecord)
  tailorFingerprintForPreset(fingerprint, appRecord.window_preset)
  fingerprint.screen = {
    width: appRecord.window_width,
    height: appRecord.window_height,
    colorDepth: 24
  }

  const [, iconPath] = await Promise.all([
    configureAppSession(appRecord, fingerprint),
    cacheAppIcon(appId, appRecord.icon_url, appRecord.url)
  ])
  registerProxyCredentials(appId, getProxyCredentials(appRecord))

  const vertical = isVerticalPreset(appRecord.window_preset)
  const wide = appRecord.window_preset === 'wide'
  let icon: Electron.NativeImage | undefined
  const windowIconPath = getCachedPngPath(appId) ?? iconPath
  if (windowIconPath) {
    icon = nativeImage.createFromPath(windowIconPath)
    if (icon.isEmpty()) icon = undefined
  }

  const win = new BrowserWindow({
    width: appRecord.window_width,
    height: appRecord.window_height,
    minWidth: vertical ? 720 : wide ? 960 : 640,
    minHeight: vertical ? 800 : 400,
    maxWidth: vertical ? 1100 : undefined,
    title: appRecord.name,
    icon,
    backgroundColor: vertical ? '#0a0a0a' : '#ffffff',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: join(__dirname, '../preload/browserShell.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      webviewTag: true,
      additionalArguments: [`--webcell-app-id=${appId}`]
    }
  })

  const applyIdentity = () => {
    applyWindowsTaskbarIdentity(win, appId, appRecord.name)
  }

  win.once('ready-to-show', () => {
    applyIdentity()
    win.show()
  })

  applyIdentity()

  if (!resolveCachedAppIcon(appId)) {
    void cacheAppIcon(appId, appRecord.icon_url, appRecord.url).then(() => {
      if (win.isDestroyed()) return
      applyIdentity()
    })
  }

  void win.loadFile(join(__dirname, '../renderer/browser-shell/index.html'), {
    query: { appId }
  })
  openWindows.set(appId, win)
  updateLastOpened(appId)
  markLayoutConfigured(appId)

  win.on('closed', () => {
    openWindows.delete(appId)
    registerProxyCredentials(appId, null)
    const record = getApp(appId)
    if (record) void bg.startBackgroundAgent(record)
  })
}

export async function deleteApp(appId: string): Promise<void> {
  closeAppWindow(appId)
  const bg = await import('./backgroundNotificationManager')
  bg.stopBackgroundAgent(appId)
  bg.clearBadge(appId)
  removeAppFromDb(appId)
  registerProxyCredentials(appId, null)
}

export function closeAllAppWindows(): void {
  for (const win of openWindows.values()) {
    if (!win.isDestroyed()) win.close()
  }
  openWindows.clear()
}

export function getOpenAppIds(): string[] {
  return [...openWindows.keys()]
}

export { FREE_APP_LIMIT }
