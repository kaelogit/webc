import { app, nativeImage, net } from 'electron'
import { execFileSync } from 'child_process'
import { existsSync, mkdirSync, statSync, unlinkSync, writeFileSync } from 'fs'
import { dirname, join, resolve } from 'path'
import pngToIco from 'png-to-ico'
import { is } from '@electron-toolkit/utils'

export function appUserModelId(appId: string): string {
  return `com.webcell.app.${appId.replace(/-/g, '')}`
}

function iconsDir(): string {
  const dir = join(app.getPath('userData'), 'icons')
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
  return dir
}

function taskbarIconPath(appId: string): string {
  return join(iconsDir(), `${appId}.ico`)
}

function pngIconPath(appId: string): string {
  return join(iconsDir(), `${appId}.png`)
}

function normalizeIconImage(img: Electron.NativeImage): Electron.NativeImage {
  const { width, height } = img.getSize()
  if (width >= 256 && height >= 256) return img
  return img.resize({ width: 256, height: 256, quality: 'best' })
}

function iconFileReady(iconPath: string): boolean {
  if (!existsSync(iconPath)) return false
  try {
    return statSync(iconPath).size > 22
  } catch {
    return false
  }
}

function isReadableImage(iconPath: string): boolean {
  if (!iconFileReady(iconPath)) return false
  if (iconPath.endsWith('.ico')) return true
  try {
    return !nativeImage.createFromPath(iconPath).isEmpty()
  } catch {
    return false
  }
}

export function resolveBundledAppIconPath(): string | undefined {
  const candidates = is.dev
    ? [join(__dirname, '../../assets/icons/icon.ico')]
    : [join(process.resourcesPath, 'app.ico'), join(__dirname, '../../assets/icons/icon.ico')]
  return candidates.find((p) => iconFileReady(p))
}

export function clearAppIconCache(appId: string): void {
  for (const path of [taskbarIconPath(appId), pngIconPath(appId)]) {
    if (existsSync(path)) {
      try {
        unlinkSync(path)
      } catch {
        /* ignore */
      }
    }
  }
}

async function writeWindowsIco(pngPath: string, icoPath: string): Promise<boolean> {
  try {
    writeFileSync(icoPath, await pngToIco(pngPath))
    return iconFileReady(icoPath)
  } catch (err) {
    console.warn('[iconCache] ICO write failed:', err)
    return false
  }
}

async function loadImageFromUrl(url: string): Promise<Electron.NativeImage | null> {
  try {
    const fromUrl = await nativeImage.createFromURL(url)
    if (!fromUrl.isEmpty()) return fromUrl
  } catch {
    /* try fetch fallback */
  }

  try {
    const response = await net.fetch(url, { bypassCustomProtocolHandlers: true })
    if (!response.ok) return null
    const buf = Buffer.from(await response.arrayBuffer())
    const img = nativeImage.createFromBuffer(buf)
    return img.isEmpty() ? null : img
  } catch (err) {
    console.warn('[iconCache] fetch failed:', url, err)
    return null
  }
}

function faviconFallbackUrl(appUrl: string | null | undefined): string | null {
  if (!appUrl) return null
  try {
    const domain = new URL(appUrl).hostname
    return domain ? `https://www.google.com/s2/favicons?domain=${domain}&sz=128` : null
  } catch {
    return null
  }
}

function resolveFetchableIconUrl(iconUrl: string | null): string | null {
  if (!iconUrl || iconUrl.startsWith('webcell-icon://')) return null
  return iconUrl
}

export function resolveCachedAppIcon(appId: string): string | undefined {
  const ico = taskbarIconPath(appId)
  return process.platform === 'win32' && iconFileReady(ico) ? resolve(ico) : undefined
}

export function getCachedPngPath(appId: string): string | undefined {
  const png = pngIconPath(appId)
  return isReadableImage(png) ? resolve(png) : undefined
}

export async function resolveRendererIconUrl(
  appId: string,
  iconUrl: string | null,
  appUrl?: string | null
): Promise<string | null> {
  if (!iconUrl && !appUrl) return null
  await cacheAppIcon(appId, iconUrl, appUrl)
  return getCachedPngPath(appId) ? `webcell-icon://${encodeURIComponent(appId)}` : iconUrl
}

async function persistIcon(appId: string, img: Electron.NativeImage): Promise<string | undefined> {
  const pngPath = pngIconPath(appId)
  const icoPath = taskbarIconPath(appId)
  const png = normalizeIconImage(img).toPNG()
  writeFileSync(pngPath, png)

  if (process.platform === 'win32') {
    const wroteIco = await writeWindowsIco(pngPath, icoPath)
    if (wroteIco) return resolve(icoPath)
    return undefined
  }

  return resolve(pngPath)
}

export async function cacheAppIcon(
  appId: string,
  iconUrl: string | null,
  appUrl?: string | null
): Promise<string | undefined> {
  const cached = resolveCachedAppIcon(appId)
  if (cached) return cached

  const pngPath = pngIconPath(appId)
  if (process.platform === 'win32' && isReadableImage(pngPath) && !iconFileReady(taskbarIconPath(appId))) {
    const wroteIco = await writeWindowsIco(pngPath, taskbarIconPath(appId))
    if (wroteIco) return resolve(taskbarIconPath(appId))
  }

  const candidates = [
    resolveFetchableIconUrl(iconUrl),
    faviconFallbackUrl(appUrl),
    faviconFallbackUrl(resolveFetchableIconUrl(iconUrl) ?? undefined)
  ].filter((url, index, list): url is string => Boolean(url) && list.indexOf(url) === index)

  for (const url of candidates) {
    const img = await loadImageFromUrl(url)
    if (!img) continue
    try {
      const path = await persistIcon(appId, img)
      if (path) return path
    } catch (err) {
      console.warn('[iconCache] persist failed:', err)
      clearAppIconCache(appId)
    }
  }

  return undefined
}

function resolveWindowIconPath(appId: string, shellIco?: string): string | undefined {
  return getCachedPngPath(appId) ?? shellIco ?? resolveBundledAppIconPath()
}

function sanitizeShortcutName(name: string): string {
  return name.replace(/[<>:"/\\|?*]/g, '').trim() || 'App'
}

function registerShortcutScriptPath(): string {
  return is.dev
    ? join(__dirname, '../../scripts/register-app-shortcut.ps1')
    : join(process.resourcesPath, 'register-app-shortcut.ps1')
}

export function ensureStartMenuShortcut(appId: string, appName: string): void {
  if (process.platform !== 'win32' || !app.isPackaged) return

  const startMenuDir = join(
    app.getPath('appData'),
    'Microsoft',
    'Windows',
    'Start Menu',
    'Programs',
    'WebCell'
  )
  const shortcutPath = join(startMenuDir, `${sanitizeShortcutName(appName)}.lnk`)
  const shellIco = resolveCachedAppIcon(appId) ?? resolveBundledAppIconPath()
  const exe = process.execPath
  const args = `--launch-app=${appId}`
  const workDir = dirname(exe)
  const modelId = appUserModelId(appId)
  const scriptPath = registerShortcutScriptPath()

  if (!existsSync(scriptPath)) {
    console.warn('[iconCache] shortcut script missing:', scriptPath)
    return
  }

  try {
    if (!existsSync(startMenuDir)) mkdirSync(startMenuDir, { recursive: true })
    execFileSync(
      'powershell.exe',
      [
        '-NoProfile',
        '-ExecutionPolicy',
        'Bypass',
        '-File',
        scriptPath,
        '-ShortcutPath',
        shortcutPath,
        '-TargetPath',
        exe,
        '-Arguments',
        args,
        '-WorkingDirectory',
        workDir,
        '-Description',
        `WebCell — ${appName}`,
        '-AppUserModelId',
        modelId,
        ...(shellIco ? ['-IconLocation', `${shellIco},0`] : [])
      ],
      { stdio: 'pipe' }
    )
  } catch (err) {
    console.warn('[iconCache] Start Menu shortcut failed:', err)
  }
}

export function applyWindowsTaskbarIdentity(
  win: Electron.BrowserWindow,
  appId: string,
  appName: string
): void {
  if (process.platform !== 'win32') return

  ensureStartMenuShortcut(appId, appName)

  const shellIco = resolveCachedAppIcon(appId) ?? resolveBundledAppIconPath()
  const relaunch = `"${process.execPath}" --launch-app=${appId}`

  try {
    win.setAppDetails({
      appId: appUserModelId(appId),
      appDisplayName: appName,
      relaunchCommand: relaunch,
      relaunchDisplayName: appName,
      ...(shellIco
        ? {
            appIconPath: shellIco,
            relaunchIconPath: shellIco,
            appIconIndex: 0
          }
        : {})
    })
  } catch (err) {
    console.warn('[iconCache] setAppDetails failed:', err)
  }

  const windowIcon = resolveWindowIconPath(appId, shellIco)
  if (windowIcon) {
    try {
      const icon = nativeImage.createFromPath(windowIcon)
      if (!icon.isEmpty()) win.setIcon(icon)
    } catch {
      /* ignore */
    }
  }
}
