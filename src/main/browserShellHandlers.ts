import { BrowserWindow, Menu, clipboard, ipcMain, shell } from 'electron'
import { join } from 'path'
import { pathToFileURL } from 'url'
import { getApp, updateAppMeta } from './db'
import { resolveFingerprint, getPartitionName } from './sessionManager'
import { tailorFingerprintForPreset } from '../shared/deviceProfile'
import { getPreferences } from './preferencesManager'

interface ContextMenuItem {
  id: string
  label: string
  enabled?: boolean
  type?: 'separator'
  accelerator?: string
}

const webviewAppIds = new Map<number, string>()

export function registerBrowserShellHandlers(): void {
  ipcMain.on('browser-shell:bootstrap', (event, appId: string) => {
    const appRecord = getApp(appId)
    if (!appRecord) {
      event.returnValue = null
      return
    }

    const webviewPreloadPath = pathToFileURL(join(__dirname, '../preload/fingerprint.js')).href

    event.returnValue = {
      appId: appRecord.id,
      appName: appRecord.name,
      preset: appRecord.window_preset,
      initialUrl: appRecord.url,
      startupMode: appRecord.startup_mode,
      externalLinkPolicy: appRecord.external_link_policy,
      spellCheck: getPreferences().spellCheck,
      searchEngine: getPreferences().searchEngine,
      partition: getPartitionName(appRecord.id),
      webviewPreloadPath,
      iconUrl: appRecord.icon_url
    }
  })

  ipcMain.on('browser-shell:register-webview', (_event, payload: { guestId: number; appId: string }) => {
    if (payload?.guestId && payload?.appId) {
      webviewAppIds.set(payload.guestId, payload.appId)
    }
  })

  ipcMain.on('fingerprint:get-for-webcontents', (event) => {
    const appId = webviewAppIds.get(event.sender.id)
    if (!appId) {
      event.returnValue = null
      return
    }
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

  ipcMain.handle('browser-shell:context-menu', (event, items: ContextMenuItem[]) => {
    const win = BrowserWindow.fromWebContents(event.sender)
    if (!win || !Array.isArray(items)) return null

    return new Promise<string | null>((resolve) => {
      let picked = false
      const finish = (id: string | null) => {
        if (picked) return
        picked = true
        resolve(id)
      }

      const template = items.map((item) => {
        if (item.type === 'separator') return { type: 'separator' as const }
        return {
          label: item.label,
          enabled: item.enabled !== false,
          accelerator: item.accelerator,
          click: () => finish(item.id)
        }
      })

      const menu = Menu.buildFromTemplate(template)
      menu.popup({ window: win, callback: () => finish(null) })
    })
  })

  ipcMain.handle('browser-shell:copy', (_event, text: string) => {
    clipboard.writeText(String(text ?? ''))
  })

  ipcMain.handle('browser-shell:open-external', (_event, url: string) => {
    if (url?.startsWith('http')) void shell.openExternal(url)
  })

  ipcMain.handle('browser-shell:set-home', (_event, payload: { appId: string; url: string }) => {
    if (!payload?.appId || !payload?.url) return false
    updateAppMeta(payload.appId, { url: payload.url })
    return true
  })

  ipcMain.handle('browser-shell:quit', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender)
    win?.close()
  })
}

export function clearWebviewRegistration(guestId: number): void {
  webviewAppIds.delete(guestId)
}
