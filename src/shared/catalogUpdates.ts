import { getCatalogApp, resolveCatalogUrl } from './catalog'
import type { WindowPreset } from './windowPresets'
import { normalizeWindowPreset } from './windowPresets'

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

  // Content already matches latest catalog — no update needed
  if (app.url === expectedUrl && app.icon_url === catalog.icon && installedRev >= catalog.revision) {
    return false
  }

  // Real update: catalog revision bumped OR url/icon changed in catalog
  return catalog.revision > installedRev || app.url !== expectedUrl || app.icon_url !== catalog.icon
}
