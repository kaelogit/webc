import { contextBridge, ipcRenderer } from 'electron'
import type { ThemeId } from '../shared/themes'

export interface ShellBootstrap {
  appId: string
  appName: string
  preset: 'vertical' | 'classic' | 'wide'
  initialUrl: string
  startupMode: 'restore' | 'home'
  externalLinkPolicy: 'new_tab' | 'external_browser'
  spellCheck: boolean
  searchEngine: 'google' | 'duckduckgo' | 'bing'
  partition: string
  webviewPreloadPath: string
  iconUrl: string | null
  theme: ThemeId
}

export interface ContextMenuItem {
  id: string
  label: string
  enabled?: boolean
  type?: 'separator'
  accelerator?: string
}

contextBridge.exposeInMainWorld('webcellShell', {
  getBootstrap: (appId: string): ShellBootstrap => ipcRenderer.sendSync('browser-shell:bootstrap', appId),
  registerWebview: (guestId: number, appId: string) =>
    ipcRenderer.send('browser-shell:register-webview', { guestId, appId }),
  showContextMenu: (items: ContextMenuItem[]): Promise<string | null> =>
    ipcRenderer.invoke('browser-shell:context-menu', items),
  copyText: (text: string) => ipcRenderer.invoke('browser-shell:copy', text),
  saveImageAs: (payload: { url: string; partition: string }) =>
    ipcRenderer.invoke('browser-shell:save-image-as', payload),
  openExternal: (url: string) => ipcRenderer.invoke('browser-shell:open-external', url),
  setHomeUrl: (appId: string, url: string) => ipcRenderer.invoke('browser-shell:set-home', { appId, url }),
  quitWindow: () => ipcRenderer.invoke('browser-shell:quit'),
  reportTitle: (appId: string, title: string) => ipcRenderer.send('app-notification:title', { appId, title }),
  onThemeChanged: (callback: (theme: ThemeId) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, theme: ThemeId) => callback(theme)
    ipcRenderer.on('theme:changed', handler)
    return () => ipcRenderer.removeListener('theme:changed', handler)
  }
})
