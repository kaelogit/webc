import { app, BrowserWindow, Menu, Tray, nativeImage } from 'electron'
import { existsSync } from 'fs'
import { join } from 'path'
import { is } from '@electron-toolkit/utils'
import { getActiveAgentCount } from './backgroundNotificationManager'

let tray: Tray | null = null

function resolveTrayIcon(): Electron.NativeImage {
  const candidates = is.dev
    ? [join(__dirname, '../../assets/icons/icon.ico')]
    : [join(process.resourcesPath, 'app.ico'), join(__dirname, '../../assets/icons/icon.ico')]
  const iconPath = candidates.find((p) => existsSync(p))
  if (iconPath) {
    const img = nativeImage.createFromPath(iconPath)
    if (!img.isEmpty()) return img
  }
  return nativeImage.createEmpty()
}

export function ensureSystemTray(): void {
  if (tray && !tray.isDestroyed()) return
  tray = new Tray(resolveTrayIcon())
  tray.setToolTip('WebCell')
  tray.on('double-click', () => focusMainWindow())
}

export function refreshSystemTray(): void {
  const count = getActiveAgentCount()
  if (count === 0) {
    if (tray && !tray.isDestroyed()) {
      tray.destroy()
      tray = null
    }
    return
  }

  ensureSystemTray()
  if (!tray) return

  tray.setContextMenu(
    Menu.buildFromTemplate([
      {
        label: `WebCell — ${count} app${count === 1 ? '' : 's'} in background`,
        enabled: false
      },
      { type: 'separator' },
      {
        label: 'Open WebCell',
        click: () => focusMainWindow()
      },
      { type: 'separator' },
      {
        label: 'Quit WebCell',
        click: () => app.quit()
      }
    ])
  )
}

function focusMainWindow(): void {
  const main =
    BrowserWindow.getAllWindows().find((w) => w.getTitle() === 'WebCell' && w.isVisible()) ??
    BrowserWindow.getAllWindows().find((w) => w.getTitle() === 'WebCell')
  if (main && !main.isDestroyed()) {
    if (main.isMinimized()) main.restore()
    main.show()
    main.focus()
  }
}
