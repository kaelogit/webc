import { BrowserWindow, Notification, nativeImage } from 'electron'
import { join } from 'path'
import { parseBadgeFromTitle } from '../shared/notificationBadge'
import { getApp, getApps, type AppRecord } from './db'
import {
  configureAppSession,
  getPartitionName,
  getProxyCredentials,
  resolveFingerprint
} from './sessionManager'
import { tailorFingerprintForPreset } from '../shared/deviceProfile'
import { getPreferences } from './preferencesManager'
import { getCachedPngPath } from './iconCache'
import { ensureSystemTray, refreshSystemTray } from './systemTray'

interface BackgroundAgent {
  win: BrowserWindow
}

const agents = new Map<string, BackgroundAgent>()
const badgeCounts = new Map<string, number>()
let dashboardWindow: BrowserWindow | null = null

export function setDashboardWindow(win: BrowserWindow | null): void {
  dashboardWindow = win
}

export function getBadgeCounts(): Record<string, number> {
  return Object.fromEntries(badgeCounts.entries())
}

export function getActiveAgentCount(): number {
  return agents.size
}

function shouldRunBackground(app: AppRecord): boolean {
  if (!getPreferences().backgroundNotifications) return false
  if (!app.background_notify) return false
  return true
}

function broadcastBadges(): void {
  const payload = getBadgeCounts()
  if (dashboardWindow && !dashboardWindow.isDestroyed()) {
    dashboardWindow.webContents.send('notifications:badges-changed', payload)
  }
}

export function setBadge(appId: string, count: number): void {
  const next = Math.max(0, Math.min(999, count))
  const prev = badgeCounts.get(appId) ?? 0
  if (prev === next) return
  if (next === 0) badgeCounts.delete(appId)
  else badgeCounts.set(appId, next)
  broadcastBadges()
  refreshSystemTray()
}

export function clearBadge(appId: string): void {
  setBadge(appId, 0)
}

function attachTitleListener(appId: string, contents: Electron.WebContents): void {
  contents.on('page-title-updated', (_event, title) => {
    setBadge(appId, parseBadgeFromTitle(title))
  })
}

export async function startBackgroundAgent(appRecord: AppRecord): Promise<void> {
  if (!shouldRunBackground(appRecord)) return
  if (agents.has(appRecord.id)) return

  const fingerprint = resolveFingerprint(appRecord)
  tailorFingerprintForPreset(fingerprint, appRecord.window_preset)
  fingerprint.screen = {
    width: appRecord.window_width,
    height: appRecord.window_height,
    colorDepth: 24
  }

  await configureAppSession(appRecord, fingerprint)
  const { registerProxyCredentials } = await import('./appManager')
  registerProxyCredentials(appRecord.id, getProxyCredentials(appRecord))

  const preloadPath = join(__dirname, '../preload/webviewGuest.js')
  const win = new BrowserWindow({
    show: false,
    width: 420,
    height: 720,
    skipTaskbar: true,
    autoHideMenuBar: true,
    webPreferences: {
      partition: getPartitionName(appRecord.id),
      preload: preloadPath,
      contextIsolation: false,
      nodeIntegration: false,
      sandbox: false,
      backgroundThrottling: false,
      additionalArguments: [`--webcell-app-id=${appRecord.id}`]
    }
  })

  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  attachTitleListener(appRecord.id, win.webContents)

  win.on('closed', () => {
    agents.delete(appRecord.id)
    refreshSystemTray()
  })

  agents.set(appRecord.id, { win })
  void win.loadURL(appRecord.url)
  ensureSystemTray()
  refreshSystemTray()
}

export function stopBackgroundAgent(appId: string): void {
  const agent = agents.get(appId)
  if (!agent) return
  if (!agent.win.isDestroyed()) agent.win.destroy()
  agents.delete(appId)
  refreshSystemTray()
}

export async function refreshBackgroundAgents(): Promise<void> {
  const apps = getApps()
  const keep = new Set<string>()

  for (const app of apps) {
    if (shouldRunBackground(app)) {
      keep.add(app.id)
      await startBackgroundAgent(app)
    }
  }

  for (const appId of [...agents.keys()]) {
    if (!keep.has(appId)) stopBackgroundAgent(appId)
  }

  if (agents.size === 0) refreshSystemTray()
}

export function stopAllBackgroundAgents(): void {
  for (const appId of [...agents.keys()]) stopBackgroundAgent(appId)
}

export function showAppNotification(
  appId: string,
  payload: { title: string; body?: string; icon?: string }
): void {
  const appRecord = getApp(appId)
  if (!appRecord) return

  const iconPath = getCachedPngPath(appId)
  let icon: Electron.NativeImage | undefined
  if (iconPath) {
    icon = nativeImage.createFromPath(iconPath)
    if (icon.isEmpty()) icon = undefined
  }

  const body = payload.body?.trim()
    ? bodyLine(payload.title, payload.body)
    : payload.title.trim() || appRecord.name

  if (!Notification.isSupported()) return

  const notification = new Notification({
    title: appRecord.name,
    body,
    icon,
    silent: false
  })

  notification.on('click', () => {
    clearBadge(appId)
    void import('./appManager').then(({ launchApp }) => launchApp(appId))
  })

  notification.show()

  const current = badgeCounts.get(appId) ?? 0
  if (current === 0) setBadge(appId, 1)
  else setBadge(appId, current + 1)
}

function bodyLine(title: string, body: string): string {
  if (!title.trim()) return body
  if (body.includes(title)) return body
  return `${title}: ${body}`
}
