import { app, BrowserWindow, nativeImage, shell } from 'electron'
import { existsSync } from 'fs'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import { initDatabase, migrateFingerprints, migrateAppDefaults, migrateVerticalFoldDimensions } from './db'
import { initPreferences, getPreferences, applyLaunchAtLogin } from './preferencesManager'
import { registerIpcHandlers } from './ipcHandlers'
import { registerBrowserShellHandlers } from './browserShellHandlers'
import { closeAllAppWindows, launchApp } from './appManager'
import {
  refreshBackgroundAgents,
  setDashboardWindow,
  stopAllBackgroundAgents,
  getActiveAgentCount
} from './backgroundNotificationManager'
import { applyThemeToAllWindows } from './themeBridge'
import { THEME_BACKGROUNDS } from '../shared/themes'
import { registerIconProtocolSchemes, registerIconProtocolHandler } from './iconProtocol'
import { initUpdateManager, registerUpdateHandlers } from './updateManager'

registerIconProtocolSchemes()

// Reduce automation signals picked up by reCAPTCHA Enterprise and similar checks.
app.commandLine.appendSwitch('disable-blink-features', 'AutomationControlled')

function getLaunchAppId(argv: string[]): string | undefined {
  return argv.find((a) => a.startsWith('--launch-app='))?.split('=')[1]
}

const pendingLaunchAppId = getLaunchAppId(process.argv)

const gotSingleInstanceLock = app.requestSingleInstanceLock()

if (!gotSingleInstanceLock) {
  app.quit()
} else {
  app.on('second-instance', (_event, argv) => {
    const launchId = getLaunchAppId(argv)
    if (launchId) {
      launchApp(launchId).catch(console.error)
    }
    const windows = BrowserWindow.getAllWindows()
    const main = windows.find((w) => w.getTitle() === 'WebCell') ?? windows[0]
    if (main && !main.isDestroyed()) {
      if (main.isMinimized()) main.restore()
      main.focus()
    }
  })
}

function resolveAppIconPath(): string | undefined {
  const candidates = is.dev
    ? [join(__dirname, '../../assets/icons/icon.ico')]
    : [join(process.resourcesPath, 'app.ico'), join(__dirname, '../../assets/icons/icon.ico')]
  return candidates.find((p) => existsSync(p))
}

function createMainWindow(): BrowserWindow {
  const theme = getPreferences().theme
  const iconPath = resolveAppIconPath()
  const mainWindow = new BrowserWindow({
    width: 1200,
    height: 780,
    minWidth: 960,
    minHeight: 640,
    show: false,
    title: 'WebCell',
    icon: iconPath ? nativeImage.createFromPath(iconPath) : undefined,
    backgroundColor: THEME_BACKGROUNDS[theme],
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => mainWindow.show())

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  return mainWindow
}

if (gotSingleInstanceLock) {
  app.whenReady().then(async () => {
    registerIconProtocolHandler()
    electronApp.setAppUserModelId('com.webcell.app')
    app.on('browser-window-created', (_, window) => optimizer.watchWindowShortcuts(window))

    initDatabase()
    migrateFingerprints()
    migrateAppDefaults()
    migrateVerticalFoldDimensions()
    initPreferences()
    registerUpdateHandlers()
    registerIpcHandlers()
    registerBrowserShellHandlers()
    applyLaunchAtLogin(getPreferences().launchAtLogin)
    applyThemeToAllWindows(getPreferences().theme)
    const mainWindow = createMainWindow()
    setDashboardWindow(mainWindow)
    initUpdateManager(mainWindow)
    void refreshBackgroundAgents()

    if (pendingLaunchAppId) {
      setTimeout(() => {
        launchApp(pendingLaunchAppId).catch(console.error)
      }, 800)
    }

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createMainWindow()
    })
  })

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin' && getActiveAgentCount() === 0) app.quit()
  })

  app.on('before-quit', () => {
    closeAllAppWindows()
    stopAllBackgroundAgents()
  })
}
