import type { ShellBootstrap, ContextMenuItem } from '../../preload/browserShell'
import { searchUrl } from '../../shared/preferences'

interface TabState {
  id: string
  url: string
  title: string
  favicon: string | null
  webview: Electron.WebviewTag
}

declare global {
  interface Window {
    webcellShell: {
      getBootstrap: (appId: string) => ShellBootstrap
      registerWebview: (guestId: number, appId: string) => void
      showContextMenu: (items: ContextMenuItem[]) => Promise<string | null>
      copyText: (text: string) => Promise<void>
      openExternal: (url: string) => Promise<void>
      setHomeUrl: (appId: string, url: string) => Promise<boolean>
      quitWindow: () => Promise<void>
    }
  }
}

const ICONS = {
  back: '<svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>',
  forward: '<svg viewBox="0 0 24 24"><path d="M9 18l6-6-6-6"/></svg>',
  reload: '<svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>',
  home: '<svg viewBox="0 0 24 24"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 10v10h14V10"/></svg>',
  copy: '<svg viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
  menu: '<svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="19" r="1.5" fill="currentColor" stroke="none"/></svg>'
}

const params = new URLSearchParams(window.location.search)
const appId = params.get('appId')
if (!appId) throw new Error('Missing appId')

const bootstrap = window.webcellShell.getBootstrap(appId)
if (!bootstrap) throw new Error('App not found')

const preset = bootstrap.preset
const isSideTabs = preset === 'vertical' || preset === 'wide'
let homeUrl = bootstrap.initialUrl
const tabs: TabState[] = []
let activeTabId: string | null = null
let tabCounter = 0
let urlEditing = false

const root = document.getElementById('root')!
root.className = `shell preset-${preset}${isSideTabs ? ' side-tabs' : ''}`

const sideLayout = `
  <aside class="tabs-side">
    <button type="button" class="side-new-tab" id="tab-add">+ New Tab</button>
    <div class="tabs-list" id="tabs-list"></div>
  </aside>
  <div class="main-column">
    <header class="toolbar">
      <div class="nav-group">
        <button type="button" class="icon-btn" id="btn-back" title="Back">${ICONS.back}</button>
        <button type="button" class="icon-btn" id="btn-forward" title="Forward">${ICONS.forward}</button>
        <button type="button" class="icon-btn" id="btn-reload" title="Reload">${ICONS.reload}</button>
        <button type="button" class="icon-btn" id="btn-home" title="Home">${ICONS.home}</button>
      </div>
      <div class="url-wrap">
        <div class="url-display" id="url-display"></div>
        <input class="url-bar hidden" id="url-bar" type="text" spellcheck="false" />
        <button type="button" class="icon-btn url-copy-btn" id="btn-copy" title="Copy URL">${ICONS.copy}</button>
      </div>
      <button type="button" class="icon-btn" id="btn-menu" title="Menu">${ICONS.menu}</button>
    </header>
    <main class="content" id="content"><div class="loading-bar" id="loading-bar"></div></main>
  </div>`

const classicLayout = `
  <header class="toolbar">
    <div class="nav-group">
      <button type="button" class="icon-btn" id="btn-back" title="Back">${ICONS.back}</button>
      <button type="button" class="icon-btn" id="btn-forward" title="Forward">${ICONS.forward}</button>
      <button type="button" class="icon-btn" id="btn-reload" title="Reload">${ICONS.reload}</button>
      <button type="button" class="icon-btn" id="btn-home" title="Home">${ICONS.home}</button>
    </div>
    <div class="url-wrap">
      <div class="url-display" id="url-display"></div>
      <input class="url-bar hidden" id="url-bar" type="text" spellcheck="false" />
      <button type="button" class="icon-btn url-copy-btn" id="btn-copy" title="Copy URL">${ICONS.copy}</button>
    </div>
    <button type="button" class="icon-btn" id="btn-menu" title="Menu">${ICONS.menu}</button>
  </header>
  <div class="tabs-top">
    <div class="tabs-scroll"><div class="tabs-list" id="tabs-list"></div></div>
    <button type="button" class="tab-add" id="tab-add" title="New tab">+</button>
  </div>
  <main class="content" id="content"><div class="loading-bar" id="loading-bar"></div></main>`

root.innerHTML = isSideTabs ? sideLayout : classicLayout

const tabsList = document.getElementById('tabs-list')!
const content = document.getElementById('content')!
const urlBar = document.getElementById('url-bar') as HTMLInputElement
const urlDisplay = document.getElementById('url-display')!
const btnBack = document.getElementById('btn-back') as HTMLButtonElement
const btnForward = document.getElementById('btn-forward') as HTMLButtonElement
const btnReload = document.getElementById('btn-reload') as HTMLButtonElement
const btnHome = document.getElementById('btn-home') as HTMLButtonElement
const btnCopy = document.getElementById('btn-copy') as HTMLButtonElement
const btnMenu = document.getElementById('btn-menu') as HTMLButtonElement
const btnAdd = document.getElementById('tab-add') as HTMLButtonElement
const loadingBar = document.getElementById('loading-bar')!

btnBack.addEventListener('click', () => activeWebview()?.goBack())
btnForward.addEventListener('click', () => activeWebview()?.goForward())
btnReload.addEventListener('click', () => activeWebview()?.reload())
btnHome.addEventListener('click', () => navigateActive(homeUrl))
btnCopy.addEventListener('click', () => {
  const wv = activeWebview()
  if (wv) void window.webcellShell.copyText(wv.getURL())
})
btnMenu.addEventListener('click', () => void showChromeMenu())
btnAdd.addEventListener('click', () => createTab(homeUrl, true))

urlDisplay.addEventListener('click', () => focusUrlBar())
urlBar.addEventListener('blur', () => blurUrlBar())
urlBar.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    navigateActive(normalizeUrl(urlBar.value))
    blurUrlBar()
  }
  if (e.key === 'Escape') blurUrlBar()
})

document.addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.key === 'l') {
    e.preventDefault()
    focusUrlBar()
  }
  if (e.ctrlKey && e.key === 'r') {
    e.preventDefault()
    activeWebview()?.reload()
  }
  if (e.ctrlKey && e.key === 't') {
    e.preventDefault()
    createTab(homeUrl, true)
  }
  if (e.ctrlKey && e.key === 'w') {
    e.preventDefault()
    if (activeTabId) closeTab(activeTabId)
  }
  if (e.ctrlKey && e.key === 'c' && !urlEditing) {
    /* let webview handle when focused */
  }
})

function shouldOpenExternally(wv: Electron.WebviewTag, url: string): boolean {
  if (bootstrap.externalLinkPolicy !== 'external_browser') return false
  try {
    const current = new URL(wv.getURL() || homeUrl)
    const target = new URL(url)
    return target.hostname !== current.hostname
  } catch {
    return false
  }
}

function tabsStorageKey(): string {
  return `webcell-tabs-${appId}`
}

interface SavedTab {
  url: string
  title: string
  active?: boolean
}

function persistTabs(): void {
  const payload: SavedTab[] = tabs.map((tab) => ({
    url: tab.webview.getURL() || tab.url,
    title: tab.title,
    active: tab.id === activeTabId
  }))
  try {
    localStorage.setItem(tabsStorageKey(), JSON.stringify(payload))
  } catch {
    /* ignore quota errors */
  }
}

function restoreTabsOnLaunch(): void {
  if (bootstrap.startupMode !== 'restore') {
    createTab(bootstrap.initialUrl, true)
    return
  }

  let saved: SavedTab[] | null = null
  try {
    const raw = localStorage.getItem(tabsStorageKey())
    saved = raw ? (JSON.parse(raw) as SavedTab[]) : null
  } catch {
    saved = null
  }

  if (!saved?.length) {
    createTab(bootstrap.initialUrl, true)
    return
  }

  const activeIndex = Math.max(0, saved.findIndex((t) => t.active))
  saved.forEach((entry, index) => {
    createTab(entry.url || bootstrap.initialUrl, index === activeIndex)
  })
}

function focusUrlBar(): void {
  const wv = activeWebview()
  urlEditing = true
  urlBar.value = wv?.getURL() ?? ''
  urlBar.classList.remove('hidden')
  urlDisplay.classList.add('hidden')
  urlBar.focus()
  urlBar.select()
}

function blurUrlBar(): void {
  urlEditing = false
  urlBar.classList.add('hidden')
  urlDisplay.classList.remove('hidden')
  updateUrlDisplay()
}

function updateUrlDisplay(): void {
  const tab = tabs.find((t) => t.id === activeTabId)
  const wv = activeWebview()
  const url = wv?.getURL() ?? tab?.url ?? ''
  const title = tab?.title ?? bootstrap.appName
  urlDisplay.textContent = title || url
  urlDisplay.title = url
}

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return homeUrl
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  if (trimmed.includes('.') && !trimmed.includes(' ')) return `https://${trimmed}`
  return searchUrl(trimmed, bootstrap.searchEngine)
}

function activeWebview(): Electron.WebviewTag | undefined {
  return tabs.find((t) => t.id === activeTabId)?.webview
}

function defaultFavicon(): string | null {
  return bootstrap.iconUrl
}

function createTab(url: string, activate: boolean): TabState {
  const id = `tab-${++tabCounter}`
  const webview = document.createElement('webview') as Electron.WebviewTag
  webview.className = 'hidden'
  webview.setAttribute('partition', bootstrap.partition)
  webview.setAttribute('preload', bootstrap.webviewPreloadPath)
  webview.setAttribute('allowpopups', '')
  webview.setAttribute(
    'webpreferences',
    'contextIsolation=yes,nodeIntegration=no,sandbox=no,webSecurity=yes'
  )
  webview.src = url

  const tab: TabState = {
    id,
    url,
    title: bootstrap.appName,
    favicon: defaultFavicon(),
    webview
  }
  tabs.push(tab)
  content.appendChild(webview)
  bindWebview(tab)
  renderTabButton(tab)
  if (activate) selectTab(id)
  persistTabs()
  return tab
}

function bindWebview(tab: TabState): void {
  const { webview } = tab

  webview.addEventListener('dom-ready', () => {
    try {
      window.webcellShell.registerWebview(webview.getWebContentsId(), bootstrap.appId)
    } catch {
      /* ignore */
    }
    updateNavState()
  })

  webview.addEventListener('page-title-updated', (e) => {
    tab.title = e.title || tab.url
    updateTabButton(tab)
    document.title = `${tab.title} — ${bootstrap.appName}`
    if (tab.id === activeTabId && !urlEditing) updateUrlDisplay()
  })

  webview.addEventListener('page-favicon-updated', (e) => {
    if (e.favicons?.[0]) tab.favicon = e.favicons[0]
    updateTabButton(tab)
  })

  webview.addEventListener('did-navigate', () => syncFromWebview(tab))
  webview.addEventListener('did-navigate-in-page', () => syncFromWebview(tab))
  webview.addEventListener('did-start-loading', () => {
    loadingBar.classList.add('active')
    updateNavState()
  })
  webview.addEventListener('did-stop-loading', () => {
    loadingBar.classList.remove('active')
    updateNavState()
  })

  webview.addEventListener('new-window', (e) => {
    e.preventDefault()
    const url = (e as Electron.NewWindowWebContentsEvent).url
    if (shouldOpenExternally(webview, url)) {
      void window.webcellShell.openExternal(url)
      return
    }
    createTab(url, true)
  })

  webview.addEventListener('context-menu', (e) => {
    void showWebviewContextMenu(tab, e as Electron.ContextMenuEvent)
  })
}

function syncFromWebview(tab: TabState): void {
  tab.url = tab.webview.getURL()
  if (tab.id === activeTabId && urlEditing) urlBar.value = tab.url
  if (tab.id === activeTabId && !urlEditing) updateUrlDisplay()
  updateNavState()
}

function selectTab(id: string): void {
  activeTabId = id
  for (const tab of tabs) {
    const active = tab.id === id
    tab.webview.classList.toggle('hidden', !active)
    updateTabButton(tab)
  }
  const current = tabs.find((t) => t.id === id)
  if (current) {
    if (urlEditing) urlBar.value = current.webview.getURL() || current.url
    else updateUrlDisplay()
    document.title = `${current.title} — ${bootstrap.appName}`
  }
  updateNavState()
  persistTabs()
}

function closeTab(id: string): void {
  if (tabs.length <= 1) return
  const idx = tabs.findIndex((t) => t.id === id)
  if (idx === -1) return
  const [removed] = tabs.splice(idx, 1)
  removed.webview.remove()
  document.getElementById(`tab-btn-${id}`)?.remove()
  if (activeTabId === id) {
    const next = tabs[Math.max(0, idx - 1)]
    selectTab(next.id)
  }
  persistTabs()
}

function renderTabButton(tab: TabState): void {
  const btn = document.createElement('button')
  btn.type = 'button'
  btn.className = 'tab'
  btn.id = `tab-btn-${tab.id}`
  const faviconSrc = tab.favicon ?? defaultFavicon()
  btn.innerHTML = `
    ${faviconSrc ? `<img class="tab-favicon" src="${escapeAttr(faviconSrc)}" alt="" />` : '<span class="tab-favicon"></span>'}
    <span class="tab-title"></span>
    <span class="tab-close" title="Close">×</span>`
  btn.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).classList.contains('tab-close')) {
      e.stopPropagation()
      closeTab(tab.id)
    } else {
      selectTab(tab.id)
    }
  })
  btn.addEventListener('contextmenu', (e) => {
    e.preventDefault()
    void showTabContextMenu(tab)
  })
  tabsList.appendChild(btn)
  updateTabButton(tab)
}

function updateTabButton(tab: TabState): void {
  const btn = document.getElementById(`tab-btn-${tab.id}`)
  if (!btn) return
  btn.classList.toggle('active', tab.id === activeTabId)
  const titleEl = btn.querySelector('.tab-title')
  if (titleEl) titleEl.textContent = tab.title
  const img = btn.querySelector('.tab-favicon') as HTMLImageElement | null
  const favicon = tab.favicon ?? defaultFavicon()
  if (img && favicon && img.src !== favicon) img.src = favicon
}

function navigateActive(url: string): void {
  const wv = activeWebview()
  if (!wv) return
  wv.loadURL(url)
  if (urlEditing) urlBar.value = url
}

function updateNavState(): void {
  const wv = activeWebview()
  btnBack.disabled = !wv?.canGoBack()
  btnForward.disabled = !wv?.canGoForward()
}

function escapeAttr(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
}

function pageUrl(wv: Electron.WebviewTag): string {
  return wv.getURL() || homeUrl
}

function pageTitle(tab: TabState): string {
  return tab.title || bootstrap.appName
}

async function runMenuAction(
  tab: TabState,
  wv: Electron.WebviewTag,
  choice: string | null,
  params?: Electron.ContextMenuParams,
  linkUrl?: string
): Promise<void> {
  if (!choice) return
  const url = pageUrl(wv)
  const title = pageTitle(tab)

  switch (choice) {
    case 'openTab':
      if (linkUrl) createTab(linkUrl, true)
      break
    case 'openWindow':
      if (linkUrl) createTab(linkUrl, true)
      break
    case 'copyLink':
      if (linkUrl) void window.webcellShell.copyText(linkUrl)
      break
    case 'openExternal':
      if (linkUrl) void window.webcellShell.openExternal(linkUrl)
      break
    case 'copyLinkText':
      if (params?.linkText) void window.webcellShell.copyText(params.linkText)
      else if (params?.selectionText) void window.webcellShell.copyText(params.selectionText)
      break
    case 'copyTitle':
      void window.webcellShell.copyText(title)
      break
    case 'copyUrl':
      void window.webcellShell.copyText(url)
      break
    case 'copy':
      wv.copy()
      break
    case 'paste':
      wv.paste()
      break
    case 'cut':
      wv.cut()
      break
    case 'selectAll':
      wv.selectAll()
      break
    case 'inspect':
      wv.openDevTools()
      break
    case 'back':
      wv.goBack()
      break
    case 'forward':
      wv.goForward()
      break
    case 'reload':
      wv.reload()
      break
    case 'print':
      wv.print()
      break
    case 'setHome':
      homeUrl = url
      await window.webcellShell.setHomeUrl(bootstrap.appId, url)
      break
    case 'quit':
      await window.webcellShell.quitWindow()
      break
    case 'newTab':
      createTab(homeUrl, true)
      break
    case 'closeTab':
      closeTab(tab.id)
      break
  }
}

function linkContextItems(wv: Electron.WebviewTag, params: Electron.ContextMenuParams): ContextMenuItem[] {
  const link = params.linkURL
  return [
    { id: 'openTab', label: 'Open in new tab', enabled: Boolean(link) },
    { id: 'openWindow', label: 'Open link in new window', enabled: Boolean(link) },
    { type: 'separator', id: 's1', label: '' },
    { id: 'copyLink', label: 'Copy Link', enabled: Boolean(link) },
    { id: 'openExternal', label: 'Open link in default web browser', enabled: Boolean(link) },
    { type: 'separator', id: 's2', label: '' },
    {
      id: 'copyLinkText',
      label: 'Copy Link Text',
      enabled: Boolean(params.linkText || params.selectionText)
    },
    { id: 'copyTitle', label: 'Copy Page Title' },
    { id: 'copyUrl', label: 'Copy URL' },
    { type: 'separator', id: 's3', label: '' },
    { id: 'inspect', label: 'Inspect' },
    { type: 'separator', id: 's4', label: '' },
    { id: 'back', label: 'Back', enabled: wv.canGoBack() },
    { id: 'forward', label: 'Forward', enabled: wv.canGoForward() },
    { id: 'reload', label: 'Reload' },
    { type: 'separator', id: 's5', label: '' },
    { id: 'print', label: 'Print' },
    { id: 'setHome', label: "Set URL as profile's home page" },
    { type: 'separator', id: 's6', label: '' },
    { id: 'quit', label: 'Quit' }
  ]
}

function pageContextItems(wv: Electron.WebviewTag, params: Electron.ContextMenuParams): ContextMenuItem[] {
  return [
    { id: 'copy', label: 'Copy', enabled: params.editFlags.canCopy, accelerator: 'Ctrl+C' },
    { type: 'separator', id: 's1', label: '' },
    { id: 'copyTitle', label: 'Copy Page Title' },
    { id: 'copyUrl', label: 'Copy URL' },
    { type: 'separator', id: 's2', label: '' },
    { id: 'inspect', label: 'Inspect' },
    { type: 'separator', id: 's3', label: '' },
    { id: 'back', label: 'Back', enabled: wv.canGoBack() },
    { id: 'forward', label: 'Forward', enabled: wv.canGoForward() },
    { id: 'reload', label: 'Reload' },
    { type: 'separator', id: 's4', label: '' },
    { id: 'print', label: 'Print' },
    { id: 'setHome', label: "Set current URL as profile's home page" },
    { type: 'separator', id: 's5', label: '' },
    { id: 'quit', label: 'Quit' }
  ]
}

async function showWebviewContextMenu(tab: TabState, event: Electron.ContextMenuEvent): Promise<void> {
  const { params } = event
  const wv = tab.webview
  const isLink = Boolean(params.linkURL)
  const items = isLink ? linkContextItems(wv, params) : pageContextItems(wv, params)
  const choice = await window.webcellShell.showContextMenu(items)
  await runMenuAction(tab, wv, choice, params, params.linkURL)
}

async function showTabContextMenu(tab: TabState): Promise<void> {
  const choice = await window.webcellShell.showContextMenu([
    { id: 'reload', label: 'Reload' },
    { id: 'copyUrl', label: 'Copy URL' },
    { type: 'separator', id: 's1', label: '' },
    { id: 'newTab', label: 'New tab' },
    { id: 'closeTab', label: 'Close tab', enabled: tabs.length > 1 }
  ])
  const wv = tab.webview
  if (choice === 'reload') wv.reload()
  if (choice === 'copyUrl') void window.webcellShell.copyText(pageUrl(wv))
  if (choice === 'newTab') createTab(homeUrl, true)
  if (choice === 'closeTab') closeTab(tab.id)
}

async function showChromeMenu(): Promise<void> {
  const tab = tabs.find((t) => t.id === activeTabId)
  const wv = activeWebview()
  if (!tab || !wv) return
  const choice = await window.webcellShell.showContextMenu([
    { id: 'newTab', label: 'New tab', accelerator: 'Ctrl+T' },
    { id: 'reload', label: 'Reload', accelerator: 'Ctrl+R' },
    { type: 'separator', id: 's1', label: '' },
    { id: 'copyUrl', label: 'Copy URL' },
    { id: 'copyTitle', label: 'Copy Page Title' },
    { id: 'setHome', label: 'Set current URL as home page' },
    { type: 'separator', id: 's2', label: '' },
    { id: 'inspect', label: 'Developer tools' },
    { id: 'quit', label: 'Quit' }
  ])
  await runMenuAction(tab, wv, choice)
}

root.addEventListener('contextmenu', (e) => {
  const target = e.target as HTMLElement
  if (target.closest('webview') || target.closest('.tab')) return
  e.preventDefault()
  void showChromeMenu()
})

restoreTabsOnLaunch()
window.addEventListener('beforeunload', () => persistTabs())
setInterval(() => persistTabs(), 5000)
