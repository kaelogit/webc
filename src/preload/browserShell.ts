import { contextBridge, ipcRenderer } from 'electron'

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
  openExternal: (url: string) => ipcRenderer.invoke('browser-shell:open-external', url),
  setHomeUrl: (appId: string, url: string) => ipcRenderer.invoke('browser-shell:set-home', { appId, url }),
  quitWindow: () => ipcRenderer.invoke('browser-shell:quit')
})
