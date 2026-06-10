import { app, BrowserWindow, ipcMain } from 'electron'
import { autoUpdater } from 'electron-updater'
import { GITHUB_RELEASES_API } from '../shared/storeProduct'

export type UpdateChannel = 'direct' | 'store'

export interface UpdateState {
  phase: 'idle' | 'checking' | 'available' | 'not-available' | 'downloading' | 'ready' | 'error'
  channel: UpdateChannel
  currentVersion: string
  latestVersion?: string
  percent?: number
  error?: string
}

let state: UpdateState = {
  phase: 'idle',
  channel: process.windowsStore ? 'store' : 'direct',
  currentVersion: app.getVersion()
}

let mainWindow: BrowserWindow | null = null

function emitState(patch: Partial<UpdateState>): void {
  state = { ...state, ...patch }
  mainWindow?.webContents.send('updates:state', state)
}

function parseVersion(v: string): number[] {
  return v
    .replace(/^v/i, '')
    .split('.')
    .map((n) => parseInt(n, 10) || 0)
}

function isNewerVersion(latest: string, current: string): boolean {
  const a = parseVersion(latest)
  const b = parseVersion(current)
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const diff = (a[i] ?? 0) - (b[i] ?? 0)
    if (diff !== 0) return diff > 0
  }
  return false
}

async function checkStoreUpdate(): Promise<void> {
  emitState({ phase: 'checking', channel: 'store' })
  try {
    const res = await fetch(GITHUB_RELEASES_API, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'WebCell' }
    })
    if (!res.ok) throw new Error(`Release check failed (${res.status})`)
    const data = (await res.json()) as { tag_name?: string }
    const latest = data.tag_name?.replace(/^v/i, '') ?? ''
    const current = app.getVersion()
    if (latest && isNewerVersion(latest, current)) {
      emitState({ phase: 'available', latestVersion: latest, channel: 'store' })
    } else {
      emitState({ phase: 'not-available', channel: 'store' })
    }
  } catch (err) {
    emitState({ phase: 'error', error: String(err), channel: 'store' })
  }
}

function setupDirectUpdater(): void {
  autoUpdater.autoDownload = false
  autoUpdater.autoInstallOnAppQuit = true

  autoUpdater.on('checking-for-update', () => emitState({ phase: 'checking', channel: 'direct' }))
  autoUpdater.on('update-available', (info) => {
    emitState({
      phase: 'available',
      latestVersion: info.version,
      channel: 'direct'
    })
  })
  autoUpdater.on('update-not-available', () => emitState({ phase: 'not-available', channel: 'direct' }))
  autoUpdater.on('download-progress', (p) => {
    emitState({ phase: 'downloading', percent: p.percent, channel: 'direct' })
  })
  autoUpdater.on('update-downloaded', (info) => {
    emitState({ phase: 'ready', latestVersion: info.version, channel: 'direct' })
  })
  autoUpdater.on('error', (err) => {
    emitState({ phase: 'error', error: err.message, channel: 'direct' })
  })
}

export function initUpdateManager(window: BrowserWindow): void {
  mainWindow = window
  state = { ...state, currentVersion: app.getVersion() }

  if (!app.isPackaged) return

  if (process.windowsStore) {
    setTimeout(() => void checkStoreUpdate(), 8000)
    setInterval(() => void checkStoreUpdate(), 6 * 60 * 60 * 1000)
    return
  }

  setupDirectUpdater()
  setTimeout(() => {
    void autoUpdater.checkForUpdates().catch((err) => {
      emitState({ phase: 'error', error: String(err), channel: 'direct' })
    })
  }, 8000)
}

export function registerUpdateHandlers(): void {
  ipcMain.handle('app:get-version', () => app.getVersion())

  ipcMain.handle('updates:get-state', () => state)

  ipcMain.handle('updates:check', async () => {
    if (!app.isPackaged) return state
    if (process.windowsStore) {
      await checkStoreUpdate()
    } else {
      await autoUpdater.checkForUpdates()
    }
    return state
  })

  ipcMain.handle('updates:download', async () => {
    if (process.windowsStore || !app.isPackaged) return state
    await autoUpdater.downloadUpdate()
    return state
  })

  ipcMain.handle('updates:install', () => {
    if (!process.windowsStore) autoUpdater.quitAndInstall()
  })
}

export function getUpdateState(): UpdateState {
  return state
}
