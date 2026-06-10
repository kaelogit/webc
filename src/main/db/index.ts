import type Database from 'better-sqlite3'
import { generateFingerprintProfile, serializeFingerprint } from '../fingerprintManager'
import type { WindowPreset } from '../../shared/windowPresets'
import { defaultWindowConfig, normalizeWindowPreset, FOLD_INNER_WIDTH, FOLD_INNER_HEIGHT } from '../../shared/windowPresets'
import { getCatalogApp, resolveCatalogUrl } from '../../shared/catalog'
import { openDatabase } from './connection'
import type { AppRecord, ProxyMode, PurchasedProxyRecord, SpaceRecord } from './types'
import type { AppStartupMode, ExternalLinkPolicy } from '../../shared/appSettings'
import { normalizeExternalLinkPolicy, normalizeStartupMode } from '../../shared/appSettings'

export type { AppRecord, ProxyMode, PurchasedProxyRecord, SpaceRecord } from './types'

let db: Database.Database

function normalizeApp(raw: Partial<AppRecord> & Pick<AppRecord, 'id' | 'name' | 'url'>): AppRecord {
  const defaults = defaultWindowConfig()
  return {
    id: raw.id,
    name: raw.name,
    url: raw.url,
    icon_url: raw.icon_url ?? null,
    catalog_id: raw.catalog_id ?? null,
    catalog_revision: raw.catalog_revision ?? null,
    space_id: raw.space_id ?? null,
    user_id: raw.user_id ?? null,
    proxy_mode: raw.proxy_mode ?? 'none',
    proxy_server: raw.proxy_server ?? null,
    proxy_port: raw.proxy_port ?? null,
    proxy_username: raw.proxy_username ?? null,
    proxy_password: raw.proxy_password ?? null,
    proxy_purchase_id: raw.proxy_purchase_id ?? null,
    lock_pin_hash: raw.lock_pin_hash ?? null,
    fingerprint_profile: raw.fingerprint_profile ?? null,
    window_preset: normalizeWindowPreset(raw.window_preset as string | undefined),
    window_width: raw.window_width ?? defaults.width,
    window_height: raw.window_height ?? defaults.height,
    layout_configured: Boolean(raw.layout_configured),
    startup_mode: normalizeStartupMode(raw.startup_mode as string | undefined),
    external_link_policy: normalizeExternalLinkPolicy(raw.external_link_policy as string | undefined),
    instance_number: raw.instance_number ?? 1,
    last_opened: raw.last_opened ?? null,
    created_at: raw.created_at ?? new Date().toISOString(),
    background_notify: raw.background_notify ?? true
  }
}

function rowToApp(row: Record<string, unknown>): AppRecord {
  return normalizeApp({
    id: row.id as string,
    name: row.name as string,
    url: row.url as string,
    icon_url: row.icon_url as string | null,
    catalog_id: row.catalog_id as string | null,
    catalog_revision: row.catalog_revision as number | null,
    space_id: row.space_id as string | null,
    user_id: row.user_id as string | null,
    proxy_mode: row.proxy_mode as ProxyMode,
    proxy_server: row.proxy_server as string | null,
    proxy_port: row.proxy_port as string | null,
    proxy_username: row.proxy_username as string | null,
    proxy_password: row.proxy_password as string | null,
    proxy_purchase_id: row.proxy_purchase_id as string | null,
    lock_pin_hash: row.lock_pin_hash as string | null,
    fingerprint_profile: row.fingerprint_profile as string | null,
    window_preset: row.window_preset as WindowPreset,
    window_width: row.window_width as number,
    window_height: row.window_height as number,
    layout_configured: Boolean(row.layout_configured),
    startup_mode: row.startup_mode as AppRecord['startup_mode'],
    external_link_policy: row.external_link_policy as AppRecord['external_link_policy'],
    instance_number: row.instance_number as number,
    last_opened: row.last_opened as string | null,
    created_at: row.created_at as string,
    background_notify: row.background_notify == null ? true : Boolean(row.background_notify)
  })
}

function rowToSpace(row: Record<string, unknown>): SpaceRecord {
  return {
    id: row.id as string,
    name: row.name as string,
    icon: row.icon as string,
    color: row.color as string,
    position: row.position as number
  }
}

function rowToProxy(row: Record<string, unknown>): PurchasedProxyRecord {
  return {
    id: row.id as string,
    user_id: row.user_id as string | null,
    plan_id: row.plan_id as string,
    webshare_proxy_id: row.webshare_proxy_id as string | null,
    label: row.label as string,
    server: row.server as string,
    port: row.port as string,
    username: row.username as string,
    password: row.password as string,
    country: row.country as string,
    type: row.type as 'residential' | 'datacenter',
    status: row.status as 'active' | 'expired',
    retail_price: row.retail_price as number | null,
    expires_at: row.expires_at as string | null,
    created_at: row.created_at as string
  }
}

const APP_COLUMNS = `
  id, name, url, icon_url, catalog_id, catalog_revision, space_id, user_id,
  proxy_mode, proxy_server, proxy_port, proxy_username, proxy_password, proxy_purchase_id,
  lock_pin_hash, fingerprint_profile, window_preset, window_width, window_height,
  layout_configured, startup_mode, external_link_policy, instance_number, last_opened, created_at,
  background_notify
`

function appToParams(appRecord: AppRecord): Record<string, unknown> {
  return {
    ...appRecord,
    layout_configured: appRecord.layout_configured ? 1 : 0,
    background_notify: appRecord.background_notify ? 1 : 0
  }
}

export function initDatabase(): void {
  db = openDatabase()
  migrateCatalogRevisions()
  migrateLayoutConfigured()
  expirePurchasedProxies()
}

export function migrateLayoutConfigured(): void {
  db.prepare(
    `UPDATE apps SET layout_configured = 1
     WHERE layout_configured = 0 AND catalog_id IS NOT NULL AND fingerprint_profile IS NOT NULL`
  ).run()
}

export function setLayoutConfigured(id: string, value: boolean): void {
  db.prepare('UPDATE apps SET layout_configured = ? WHERE id = ?').run(value ? 1 : 0, id)
}

export function migrateCatalogRevisions(): void {
  const apps = getApps()
  for (const appRecord of apps) {
    if (!appRecord.catalog_id) continue
    const catalog = getCatalogApp(appRecord.catalog_id)
    if (!catalog) continue
    const preset = normalizeWindowPreset(appRecord.window_preset)
    const expectedUrl = resolveCatalogUrl(catalog, preset)

    if (appRecord.icon_url?.startsWith('webcell-icon://')) {
      db.prepare('UPDATE apps SET icon_url = ? WHERE id = ?').run(catalog.icon, appRecord.id)
      appRecord.icon_url = catalog.icon
    }

    if (appRecord.url === expectedUrl && appRecord.icon_url === catalog.icon) {
      if ((appRecord.catalog_revision ?? 0) !== catalog.revision) {
        db.prepare('UPDATE apps SET catalog_revision = ? WHERE id = ?').run(catalog.revision, appRecord.id)
      }
    }
  }
}

export function getApps(): AppRecord[] {
  return db
    .prepare(`SELECT ${APP_COLUMNS} FROM apps ORDER BY created_at DESC`)
    .all()
    .map((row) => rowToApp(row as Record<string, unknown>))
}

export function getApp(id: string): AppRecord | undefined {
  const row = db.prepare(`SELECT ${APP_COLUMNS} FROM apps WHERE id = ?`).get(id)
  return row ? rowToApp(row as Record<string, unknown>) : undefined
}

export function getAppCount(): number {
  const row = db.prepare('SELECT COUNT(*) AS c FROM apps').get() as { c: number }
  return row.c
}

export function getInstanceCount(catalogId: string): number {
  const row = db.prepare('SELECT COUNT(*) AS c FROM apps WHERE catalog_id = ?').get(catalogId) as {
    c: number
  }
  return row.c
}

export function insertApp(appRecord: {
  id: string
  name: string
  url: string
  catalogId?: string | null
  iconUrl?: string | null
  spaceId?: string | null
  userId?: string | null
  instanceNumber: number
  fingerprintProfile?: string | null
  windowPreset?: WindowPreset
  windowWidth?: number
  windowHeight?: number
  catalogRevision?: number
  layoutConfigured?: boolean
}): void {
  const record = normalizeApp({
    id: appRecord.id,
    name: appRecord.name,
    url: appRecord.url,
    catalog_id: appRecord.catalogId ?? null,
    catalog_revision: appRecord.catalogRevision ?? null,
    icon_url: appRecord.iconUrl ?? null,
    space_id: appRecord.spaceId ?? null,
    user_id: appRecord.userId ?? null,
    fingerprint_profile: appRecord.fingerprintProfile ?? null,
    window_preset: appRecord.windowPreset,
    window_width: appRecord.windowWidth,
    window_height: appRecord.windowHeight,
    layout_configured: appRecord.layoutConfigured ?? Boolean(appRecord.windowPreset),
    instance_number: appRecord.instanceNumber,
    created_at: new Date().toISOString()
  })

  db.prepare(
    `INSERT INTO apps (${APP_COLUMNS}) VALUES (
      @id, @name, @url, @icon_url, @catalog_id, @catalog_revision, @space_id, @user_id,
      @proxy_mode, @proxy_server, @proxy_port, @proxy_username, @proxy_password, @proxy_purchase_id,
      @lock_pin_hash, @fingerprint_profile, @window_preset, @window_width, @window_height,
      @layout_configured, @startup_mode, @external_link_policy, @instance_number, @last_opened, @created_at,
      @background_notify
    )`
  ).run(appToParams(record))
}

export function updateAppFromCatalog(
  id: string,
  updates: { url: string; iconUrl: string; catalogRevision: number }
): AppRecord | undefined {
  db.prepare('UPDATE apps SET url = ?, icon_url = ?, catalog_revision = ? WHERE id = ?').run(
    updates.url,
    updates.iconUrl,
    updates.catalogRevision,
    id
  )
  return getApp(id)
}

export function updateAppLayout(
  id: string,
  layout: { preset: WindowPreset; width: number; height: number; url?: string }
): AppRecord | undefined {
  if (layout.url) {
    db.prepare(
      `UPDATE apps SET window_preset = ?, window_width = ?, window_height = ?, url = ?, layout_configured = 1 WHERE id = ?`
    ).run(layout.preset, layout.width, layout.height, layout.url, id)
  } else {
    db.prepare(
      `UPDATE apps SET window_preset = ?, window_width = ?, window_height = ?, layout_configured = 1 WHERE id = ?`
    ).run(layout.preset, layout.width, layout.height, id)
  }
  return getApp(id)
}

export function markLayoutConfigured(id: string): AppRecord | undefined {
  db.prepare('UPDATE apps SET layout_configured = 1 WHERE id = ?').run(id)
  return getApp(id)
}

export function updateAppMeta(id: string, updates: { name?: string; url?: string }): AppRecord | undefined {
  if (updates.name != null) db.prepare('UPDATE apps SET name = ? WHERE id = ?').run(updates.name, id)
  if (updates.url != null) db.prepare('UPDATE apps SET url = ? WHERE id = ?').run(updates.url, id)
  return getApp(id)
}

export function updateAppSettings(
  id: string,
  updates: {
    startup_mode?: AppStartupMode
    external_link_policy?: ExternalLinkPolicy
    url?: string
    background_notify?: boolean
  }
): AppRecord | undefined {
  if (updates.startup_mode != null) {
    db.prepare('UPDATE apps SET startup_mode = ? WHERE id = ?').run(updates.startup_mode, id)
  }
  if (updates.external_link_policy != null) {
    db.prepare('UPDATE apps SET external_link_policy = ? WHERE id = ?').run(updates.external_link_policy, id)
  }
  if (updates.url != null) {
    db.prepare('UPDATE apps SET url = ? WHERE id = ?').run(updates.url, id)
  }
  if (updates.background_notify != null) {
    db.prepare('UPDATE apps SET background_notify = ? WHERE id = ?').run(updates.background_notify ? 1 : 0, id)
  }
  return getApp(id)
}

export function saveFingerprint(id: string, profile: string): void {
  db.prepare('UPDATE apps SET fingerprint_profile = ? WHERE id = ?').run(profile, id)
}

export function updateAppSpace(id: string, spaceId: string | null): void {
  db.prepare('UPDATE apps SET space_id = ? WHERE id = ?').run(spaceId, id)
}

export function setAppLock(id: string, pinHash: string | null): void {
  db.prepare('UPDATE apps SET lock_pin_hash = ? WHERE id = ?').run(pinHash, id)
}

export function updateSpace(id: string, updates: Partial<Pick<SpaceRecord, 'name' | 'icon' | 'color'>>): void {
  if (updates.name != null) db.prepare('UPDATE spaces SET name = ? WHERE id = ?').run(updates.name, id)
  if (updates.icon != null) db.prepare('UPDATE spaces SET icon = ? WHERE id = ?').run(updates.icon, id)
  if (updates.color != null) db.prepare('UPDATE spaces SET color = ? WHERE id = ?').run(updates.color, id)
}

export function migrateAppDefaults(): void {
  const version = db.pragma('user_version', { simple: true }) as number
  if (version >= 3) return

  db.prepare("UPDATE apps SET startup_mode = 'restore' WHERE startup_mode = 'home'").run()
  db.pragma('user_version = 3')
}

export function migrateVerticalFoldDimensions(): void {
  const version = db.pragma('user_version', { simple: true }) as number
  if (version >= 4) return

  db.prepare(
    `UPDATE apps SET window_width = ?, window_height = ?
     WHERE window_preset = 'vertical' AND window_width <= 500`
  ).run(FOLD_INNER_WIDTH, FOLD_INNER_HEIGHT)
  db.pragma('user_version = 4')
}

export function migrateFingerprints(): void {
  const version = db.pragma('user_version', { simple: true }) as number
  const stmt = db.prepare('UPDATE apps SET fingerprint_profile = ? WHERE id = ?')

  if (version < 2) {
    const apps = db.prepare('SELECT id FROM apps').all() as { id: string }[]
    for (const { id } of apps) {
      stmt.run(serializeFingerprint(generateFingerprintProfile(id)), id)
    }
    db.pragma('user_version = 2')
    return
  }

  const missing = db.prepare('SELECT id FROM apps WHERE fingerprint_profile IS NULL').all() as { id: string }[]
  for (const { id } of missing) {
    stmt.run(serializeFingerprint(generateFingerprintProfile(id)), id)
  }
}

export function getAppsBySpace(spaceId: string | null): AppRecord[] {
  if (spaceId) {
    return db
      .prepare(`SELECT ${APP_COLUMNS} FROM apps WHERE space_id = ? ORDER BY created_at DESC`)
      .all(spaceId)
      .map((row) => rowToApp(row as Record<string, unknown>))
  }
  return db
    .prepare(`SELECT ${APP_COLUMNS} FROM apps WHERE space_id IS NULL ORDER BY created_at DESC`)
    .all()
    .map((row) => rowToApp(row as Record<string, unknown>))
}

export function replaceAll(
  apps: AppRecord[],
  spaces: SpaceRecord[],
  purchasedProxies?: PurchasedProxyRecord[]
): void {
  const run = db.transaction(() => {
    db.prepare('DELETE FROM apps').run()
    db.prepare('DELETE FROM spaces').run()

    const insertApp = db.prepare(
      `INSERT INTO apps (${APP_COLUMNS}) VALUES (
        @id, @name, @url, @icon_url, @catalog_id, @catalog_revision, @space_id, @user_id,
        @proxy_mode, @proxy_server, @proxy_port, @proxy_username, @proxy_password, @proxy_purchase_id,
        @lock_pin_hash, @fingerprint_profile, @window_preset, @window_width, @window_height,
        @layout_configured, @startup_mode, @external_link_policy, @instance_number, @last_opened, @created_at,
        @background_notify
      )`
    )
    for (const a of apps) insertApp.run(appToParams(normalizeApp(a)))

    const insertSpace = db.prepare(
      'INSERT INTO spaces (id, name, icon, color, position) VALUES (@id, @name, @icon, @color, @position)'
    )
    for (const s of spaces) insertSpace.run(s)

    if (purchasedProxies) {
      db.prepare('DELETE FROM purchased_proxies').run()
      const insertProxy = db.prepare(
        `INSERT INTO purchased_proxies (
          id, user_id, plan_id, webshare_proxy_id, label, server, port, username, password,
          country, type, status, retail_price, expires_at, created_at
        ) VALUES (
          @id, @user_id, @plan_id, @webshare_proxy_id, @label, @server, @port, @username, @password,
          @country, @type, @status, @retail_price, @expires_at, @created_at
        )`
      )
      for (const p of purchasedProxies) insertProxy.run(p)
    }
  })
  run()
}

export function updateAppProxy(
  id: string,
  proxy: {
    mode: ProxyMode
    server?: string | null
    port?: string | null
    username?: string | null
    password?: string | null
    purchaseId?: string | null
  }
): void {
  if (proxy.mode === 'store') {
    db.prepare(
      `UPDATE apps SET proxy_mode = 'store', proxy_purchase_id = ?, proxy_server = NULL, proxy_port = NULL,
       proxy_username = NULL, proxy_password = NULL WHERE id = ?`
    ).run(proxy.purchaseId ?? null, id)
  } else if (proxy.mode === 'custom') {
    db.prepare(
      `UPDATE apps SET proxy_mode = 'custom', proxy_purchase_id = NULL, proxy_server = ?, proxy_port = ?,
       proxy_username = ?, proxy_password = ? WHERE id = ?`
    ).run(proxy.server ?? null, proxy.port ?? null, proxy.username ?? null, proxy.password ?? null, id)
  } else {
    db.prepare(
      `UPDATE apps SET proxy_mode = 'none', proxy_purchase_id = NULL, proxy_server = NULL, proxy_port = NULL,
       proxy_username = NULL, proxy_password = NULL WHERE id = ?`
    ).run(id)
  }
}

export function deleteApp(id: string): void {
  db.prepare('DELETE FROM apps WHERE id = ?').run(id)
}

export function updateLastOpened(id: string): void {
  db.prepare('UPDATE apps SET last_opened = ? WHERE id = ?').run(new Date().toISOString(), id)
}

export function getSpaces(): SpaceRecord[] {
  return db
    .prepare('SELECT id, name, icon, color, position FROM spaces ORDER BY position ASC, name ASC')
    .all()
    .map((row) => rowToSpace(row as Record<string, unknown>))
}

export function insertSpace(space: SpaceRecord): void {
  db.prepare('INSERT INTO spaces (id, name, icon, color, position) VALUES (@id, @name, @icon, @color, @position)').run(
    space
  )
}

export function deleteSpace(id: string): void {
  const run = db.transaction(() => {
    db.prepare('DELETE FROM spaces WHERE id = ?').run(id)
    db.prepare('UPDATE apps SET space_id = NULL WHERE space_id = ?').run(id)
  })
  run()
}

export function getPurchasedProxies(): PurchasedProxyRecord[] {
  return db
    .prepare(
      `SELECT id, user_id, plan_id, webshare_proxy_id, label, server, port, username, password,
              country, type, status, retail_price, expires_at, created_at
       FROM purchased_proxies ORDER BY created_at DESC`
    )
    .all()
    .map((row) => rowToProxy(row as Record<string, unknown>))
}

export function getPurchasedProxy(id: string): PurchasedProxyRecord | undefined {
  const row = db
    .prepare(
      `SELECT id, user_id, plan_id, webshare_proxy_id, label, server, port, username, password,
              country, type, status, retail_price, expires_at, created_at
       FROM purchased_proxies WHERE id = ?`
    )
    .get(id)
  return row ? rowToProxy(row as Record<string, unknown>) : undefined
}

export function insertPurchasedProxy(proxy: PurchasedProxyRecord): void {
  db.prepare(
    `INSERT INTO purchased_proxies (
      id, user_id, plan_id, webshare_proxy_id, label, server, port, username, password,
      country, type, status, retail_price, expires_at, created_at
    ) VALUES (
      @id, @user_id, @plan_id, @webshare_proxy_id, @label, @server, @port, @username, @password,
      @country, @type, @status, @retail_price, @expires_at, @created_at
    )`
  ).run(proxy)
}

export function upsertPurchasedProxy(proxy: PurchasedProxyRecord): void {
  db.prepare(
    `INSERT INTO purchased_proxies (
      id, user_id, plan_id, webshare_proxy_id, label, server, port, username, password,
      country, type, status, retail_price, expires_at, created_at
    ) VALUES (
      @id, @user_id, @plan_id, @webshare_proxy_id, @label, @server, @port, @username, @password,
      @country, @type, @status, @retail_price, @expires_at, @created_at
    )
    ON CONFLICT(id) DO UPDATE SET
      user_id = excluded.user_id,
      plan_id = excluded.plan_id,
      webshare_proxy_id = excluded.webshare_proxy_id,
      label = excluded.label,
      server = excluded.server,
      port = excluded.port,
      username = excluded.username,
      password = excluded.password,
      country = excluded.country,
      type = excluded.type,
      status = excluded.status,
      retail_price = excluded.retail_price,
      expires_at = excluded.expires_at,
      created_at = excluded.created_at`
  ).run(proxy)
}

export function expirePurchasedProxies(): number {
  const now = new Date().toISOString()
  const expire = db.transaction((): number => {
    const expired = db
      .prepare(
        `SELECT id FROM purchased_proxies
         WHERE status = 'active' AND expires_at IS NOT NULL AND expires_at < ?`
      )
      .all(now) as { id: string }[]

    if (expired.length === 0) return 0

    db.prepare(
      `UPDATE purchased_proxies SET status = 'expired'
       WHERE status = 'active' AND expires_at IS NOT NULL AND expires_at < ?`
    ).run(now)

    const detach = db.prepare(
      `UPDATE apps SET proxy_mode = 'none', proxy_purchase_id = NULL
       WHERE proxy_mode = 'store' AND proxy_purchase_id = ?`
    )
    for (const { id } of expired) detach.run(id)

    return expired.length
  })
  return expire()
}
