import { app, nativeImage } from 'electron'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs'
import { join, resolve } from 'path'

export function appUserModelId(appId: string): string {
  return `com.webcell.app.${appId.replace(/-/g, '')}`
}

function iconsDir(): string {
  const dir = join(app.getPath('userData'), 'icons')
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
  return dir
}

/** Wrap PNG bytes in a single-image .ico container (Windows Vista+). */
function pngBufferToIco(png: Buffer): Buffer {
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(1, 4)

  const entry = Buffer.alloc(16)
  entry[0] = 0
  entry[1] = 0
  entry[2] = 0
  entry[3] = 0
  entry.writeUInt16LE(1, 4)
  entry.writeUInt16LE(32, 6)
  entry.writeUInt32LE(png.length, 8)
  entry.writeUInt32LE(22, 12)

  return Buffer.concat([header, entry, png])
}

function writeIcoFromPng(pngPath: string, icoPath: string): boolean {
  try {
    const png = readFileSync(pngPath)
    writeFileSync(icoPath, pngBufferToIco(png))
    return true
  } catch {
    return false
  }
}

function taskbarIconPath(appId: string): string {
  const dir = iconsDir()
  return process.platform === 'win32' ? join(dir, `${appId}.ico`) : join(dir, `${appId}.png`)
}

function pngIconPath(appId: string): string {
  return join(iconsDir(), `${appId}.png`)
}

function normalizeIconImage(img: Electron.NativeImage): Electron.NativeImage {
  const { width, height } = img.getSize()
  if (width >= 256 && height >= 256) return img
  return img.resize({ width: 256, height: 256, quality: 'best' })
}

export function resolveCachedAppIcon(appId: string): string | undefined {
  const ico = taskbarIconPath(appId)
  const png = pngIconPath(appId)
  if (process.platform === 'win32') {
    if (existsSync(ico)) return resolve(ico)
    if (existsSync(png) && writeIcoFromPng(png, ico)) return resolve(ico)
    return undefined
  }
  return existsSync(png) ? resolve(png) : undefined
}

export function getCachedPngPath(appId: string): string | undefined {
  const png = pngIconPath(appId)
  return existsSync(png) ? resolve(png) : undefined
}

export async function resolveRendererIconUrl(
  appId: string,
  iconUrl: string | null
): Promise<string | null> {
  if (!iconUrl) return null
  await cacheAppIcon(appId, iconUrl)
  return getCachedPngPath(appId) ? `webcell-icon://${encodeURIComponent(appId)}` : iconUrl
}

export async function cacheAppIcon(appId: string, iconUrl: string | null): Promise<string | undefined> {
  if (!iconUrl) return undefined

  const cached = resolveCachedAppIcon(appId)
  if (cached) return cached

  const pngPath = pngIconPath(appId)
  const icoPath = taskbarIconPath(appId)

  try {
    const img = await nativeImage.createFromURL(iconUrl)
    if (img.isEmpty()) return undefined

    const png = normalizeIconImage(img).toPNG()
    writeFileSync(pngPath, png)

    if (process.platform === 'win32') {
      writeFileSync(icoPath, pngBufferToIco(png))
      return resolve(icoPath)
    }
    return resolve(pngPath)
  } catch {
    return undefined
  }
}

export function applyWindowsTaskbarIdentity(
  win: Electron.BrowserWindow,
  appId: string,
  appName: string,
  iconPath?: string
): void {
  if (process.platform !== 'win32') return

  const absIcon = iconPath ? resolve(iconPath) : undefined
  const relaunch = `"${process.execPath}" --launch-app=${appId}`

  try {
    win.setAppDetails({
      appId: appUserModelId(appId),
      appIconPath: absIcon,
      relaunchIconPath: absIcon,
      relaunchDisplayName: appName,
      relaunchCommand: relaunch,
      appDisplayName: appName
    })
  } catch {
    /* optional on some Windows builds */
  }

  if (absIcon && existsSync(absIcon)) {
    try {
      const icon = nativeImage.createFromPath(absIcon)
      if (!icon.isEmpty()) win.setIcon(icon)
    } catch {
      /* ignore */
    }
  }
}
