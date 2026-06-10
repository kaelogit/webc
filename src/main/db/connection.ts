import Database from 'better-sqlite3'
import { existsSync, mkdirSync, readFileSync, renameSync } from 'fs'
import { join } from 'path'
import { app } from 'electron'
import type { DatabaseFile } from './types'

export function openDatabase(): Database.Database {
  const dir = app.getPath('userData')
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true })

  const dbPath = join(dir, 'webcell.db')
  const jsonPath = join(dir, 'webcell.json')

  const db = new Database(dbPath)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  db.pragma('synchronous = NORMAL')

  runMigrations(db)

  if (isEmpty(db) && existsSync(jsonPath)) {
    migrateFromJson(db, jsonPath)
    renameSync(jsonPath, `${jsonPath}.migrated`)
  }

  return db
}

function isEmpty(db: Database.Database): boolean {
  const apps = db.prepare('SELECT COUNT(*) AS c FROM apps').get() as { c: number }
  return apps.c === 0
}

function runMigrations(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS apps (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      url TEXT NOT NULL,
      icon_url TEXT,
      catalog_id TEXT,
      catalog_revision INTEGER,
      space_id TEXT,
      user_id TEXT,
      proxy_mode TEXT NOT NULL DEFAULT 'none',
      proxy_server TEXT,
      proxy_port TEXT,
      proxy_username TEXT,
      proxy_password TEXT,
      proxy_purchase_id TEXT,
      lock_pin_hash TEXT,
      fingerprint_profile TEXT,
      window_preset TEXT NOT NULL DEFAULT 'classic',
      window_width INTEGER NOT NULL DEFAULT 1280,
      window_height INTEGER NOT NULL DEFAULT 800,
      layout_configured INTEGER NOT NULL DEFAULT 0,
      instance_number INTEGER NOT NULL DEFAULT 1,
      last_opened TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS spaces (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      icon TEXT NOT NULL DEFAULT '🗂️',
      color TEXT NOT NULL DEFAULT '#6366f1',
      position INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS purchased_proxies (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT,
      plan_id TEXT NOT NULL,
      webshare_proxy_id TEXT,
      label TEXT NOT NULL,
      server TEXT NOT NULL,
      port TEXT NOT NULL,
      username TEXT NOT NULL,
      password TEXT NOT NULL,
      country TEXT,
      type TEXT NOT NULL DEFAULT 'residential',
      status TEXT NOT NULL DEFAULT 'active',
      retail_price REAL,
      expires_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_apps_space ON apps(space_id);
    CREATE INDEX IF NOT EXISTS idx_apps_catalog ON apps(catalog_id);
    CREATE INDEX IF NOT EXISTS idx_apps_created ON apps(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_apps_proxy_purchase ON apps(proxy_purchase_id);
    CREATE INDEX IF NOT EXISTS idx_spaces_position ON spaces(position);
    CREATE INDEX IF NOT EXISTS idx_proxies_status ON purchased_proxies(status);
    CREATE INDEX IF NOT EXISTS idx_proxies_expires ON purchased_proxies(expires_at) WHERE status = 'active';
    CREATE INDEX IF NOT EXISTS idx_proxies_user ON purchased_proxies(user_id);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_proxies_webshare ON purchased_proxies(webshare_proxy_id)
      WHERE webshare_proxy_id IS NOT NULL;
  `)

  migrateAppSettingsColumns(db)
}

function migrateAppSettingsColumns(db: Database.Database): void {
  const cols = db.prepare('PRAGMA table_info(apps)').all() as { name: string }[]
  const names = new Set(cols.map((c) => c.name))
  if (!names.has('startup_mode')) {
    db.exec(`ALTER TABLE apps ADD COLUMN startup_mode TEXT NOT NULL DEFAULT 'restore'`)
  }
  if (!names.has('external_link_policy')) {
    db.exec(`ALTER TABLE apps ADD COLUMN external_link_policy TEXT NOT NULL DEFAULT 'new_tab'`)
  }
  if (!names.has('background_notify')) {
    db.exec(`ALTER TABLE apps ADD COLUMN background_notify INTEGER NOT NULL DEFAULT 1`)
  }
}

function migrateFromJson(db: Database.Database, jsonPath: string): void {
  const parsed = JSON.parse(readFileSync(jsonPath, 'utf-8')) as Partial<DatabaseFile>
  const importAll = db.transaction(() => {
    for (const row of parsed.apps ?? []) {
      const app = row as Record<string, unknown>
      db.prepare(
        `INSERT OR REPLACE INTO apps (
          id, name, url, icon_url, catalog_id, catalog_revision, space_id, user_id,
          proxy_mode, proxy_server, proxy_port, proxy_username, proxy_password, proxy_purchase_id,
          lock_pin_hash, fingerprint_profile, window_preset, window_width, window_height,
          layout_configured, instance_number, last_opened, created_at
        ) VALUES (
          @id, @name, @url, @icon_url, @catalog_id, @catalog_revision, @space_id, @user_id,
          @proxy_mode, @proxy_server, @proxy_port, @proxy_username, @proxy_password, @proxy_purchase_id,
          @lock_pin_hash, @fingerprint_profile, @window_preset, @window_width, @window_height,
          @layout_configured, @instance_number, @last_opened, @created_at
        )`
      ).run({
        ...app,
        layout_configured: app.layout_configured ? 1 : 0
      })
    }
    for (const row of parsed.spaces ?? []) {
      db.prepare(
        `INSERT OR REPLACE INTO spaces (id, name, icon, color, position) VALUES (@id, @name, @icon, @color, @position)`
      ).run(row)
    }
    for (const row of parsed.purchased_proxies ?? []) {
      db.prepare(
        `INSERT OR REPLACE INTO purchased_proxies (
          id, user_id, plan_id, webshare_proxy_id, label, server, port, username, password,
          country, type, status, retail_price, expires_at, created_at
        ) VALUES (
          @id, @user_id, @plan_id, @webshare_proxy_id, @label, @server, @port, @username, @password,
          @country, @type, @status, @retail_price, @expires_at, @created_at
        )`
      ).run(row)
    }
  })
  importAll()
}
