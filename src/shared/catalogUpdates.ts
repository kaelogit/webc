import { getCatalogApp, resolveCatalogUrl } from './catalog'
import type { WindowPreset } from './windowPresets'
import { normalizeWindowPreset } from './windowPresets'

/** Local-only icon URLs from apps:list — not comparable to catalog favicon URLs. */
export function isLocalRendererIconUrl(iconUrl: string | null | undefined): boolean {
  return Boolean(iconUrl?.startsWith('webcell-icon://'))
}

export function catalogIconMatches(appIconUrl: string | null, catalogIcon: string): boolean {
  if (!appIconUrl || isLocalRendererIconUrl(appIconUrl)) return true
  return appIconUrl === catalogIcon
}

export function appHasCatalogUpdate(app: {
  catalog_id: string | null
  catalog_revision: number | null
  url: string
  icon_url: string | null
  window_preset: WindowPreset | string
}): boolean {
  if (!app.catalog_id) return false

  const catalog = getCatalogApp(app.catalog_id)
  if (!catalog) return false

  const preset = normalizeWindowPreset(app.window_preset)
  const expectedUrl = resolveCatalogUrl(catalog, preset)
  const installedRev = app.catalog_revision ?? 0

  if (
    installedRev >= catalog.revision &&
    app.url === expectedUrl &&
    catalogIconMatches(app.icon_url, catalog.icon)
  ) {
    return false
  }

  return (
    catalog.revision > installedRev ||
    app.url !== expectedUrl ||
    !catalogIconMatches(app.icon_url, catalog.icon)
  )
}
