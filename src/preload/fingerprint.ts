import { ipcRenderer } from 'electron'

function readAppId(): string | undefined {
  const arg = process.argv.find((a) => a.startsWith('--webcell-app-id='))
  return arg?.slice('--webcell-app-id='.length)
}

const appId = readAppId()
const fp =
  (appId ? ipcRenderer.sendSync('fingerprint:get', appId) : null) ??
  ipcRenderer.sendSync('fingerprint:get-for-webcontents')

if (fp) {
  const define = (obj: object, prop: string, value: unknown) => {
    try {
      Object.defineProperty(obj, prop, { get: () => value, configurable: true })
    } catch {
      /* ignore read-only props */
    }
  }

  define(navigator, 'userAgent', fp.userAgent)
  define(navigator, 'platform', fp.platform)
  define(navigator, 'language', fp.language)
  define(navigator, 'languages', fp.languages)
  define(navigator, 'hardwareConcurrency', fp.hardwareConcurrency)
  define(navigator, 'deviceMemory', fp.deviceMemory)

  define(screen, 'width', fp.screen.width)
  define(screen, 'height', fp.screen.height)
  define(screen, 'availWidth', fp.screen.width)
  define(screen, 'availHeight', fp.screen.height - 40)
  define(screen, 'colorDepth', fp.screen.colorDepth)

  const OriginalDateTimeFormat = Intl.DateTimeFormat
  // @ts-expect-error override for fingerprint consistency
  Intl.DateTimeFormat = function (locale?: string | string[], options?: Intl.DateTimeFormatOptions) {
    const opts = { ...(options ?? {}), timeZone: options?.timeZone ?? fp.timezone }
    return new OriginalDateTimeFormat(locale, opts)
  }
  Intl.DateTimeFormat.prototype = OriginalDateTimeFormat.prototype

  const originalResolved = OriginalDateTimeFormat.prototype.resolvedOptions
  OriginalDateTimeFormat.prototype.resolvedOptions = function () {
    const result = originalResolved.call(this)
    return { ...result, timeZone: fp.timezone }
  }

  const originalToDataURL = HTMLCanvasElement.prototype.toDataURL
  HTMLCanvasElement.prototype.toDataURL = function (...args: Parameters<typeof originalToDataURL>) {
    const ctx = this.getContext('2d')
    if (ctx && this.width > 0 && this.height > 0) {
      try {
        const imageData = ctx.getImageData(0, 0, this.width, this.height)
        for (let i = 0; i < imageData.data.length; i += 137) {
          imageData.data[i] ^= (fp.canvasNoise >> (i % 24)) & 0x03
        }
        ctx.putImageData(imageData, 0, 0)
      } catch {
        /* tainted canvas */
      }
    }
    return originalToDataURL.apply(this, args)
  }

  const getParameter = WebGLRenderingContext.prototype.getParameter
  WebGLRenderingContext.prototype.getParameter = function (parameter: number) {
    if (parameter === 37445) return fp.webglVendor
    if (parameter === 37446) return fp.webglRenderer
    return getParameter.call(this, parameter)
  }

  if (typeof WebGL2RenderingContext !== 'undefined') {
    const getParameter2 = WebGL2RenderingContext.prototype.getParameter
    WebGL2RenderingContext.prototype.getParameter = function (parameter: number) {
      if (parameter === 37445) return fp.webglVendor
      if (parameter === 37446) return fp.webglRenderer
      return getParameter2.call(this, parameter)
    }
  }

  const originalGetChannelData = AudioBuffer.prototype.getChannelData
  AudioBuffer.prototype.getChannelData = function (channel: number) {
    const data = originalGetChannelData.call(this, channel)
    for (let i = 0; i < data.length; i += 127) {
      data[i] += fp.audioNoise * 0.00001
    }
    return data
  }
}
