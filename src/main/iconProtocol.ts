import { protocol } from 'electron'
import { existsSync } from 'fs'
import { getCachedPngPath } from './iconCache'

export function registerIconProtocolSchemes(): void {
  protocol.registerSchemesAsPrivileged([
    {
      scheme: 'webcell-icon',
      privileges: {
        standard: true,
        secure: true,
        bypassCSP: true,
        supportFetchAPI: true,
        corsEnabled: true,
        stream: true
      }
    }
  ])
}

export function registerIconProtocolHandler(): void {
  protocol.registerFileProtocol('webcell-icon', (request, callback) => {
    const appId = decodeURIComponent(request.url.replace(/^webcell-icon:\/\//, '').replace(/\/$/, ''))
    const pngPath = getCachedPngPath(appId)
    if (pngPath && existsSync(pngPath)) {
      callback({ path: pngPath })
      return
    }
    callback({ error: -6 })
  })
}
