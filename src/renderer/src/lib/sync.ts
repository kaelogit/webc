import { getCatalogApp } from '@shared/catalog'
import { supabase } from './supabase'
import { useAuthStore } from '../store/authStore'
import type { AppRecord, SpaceRecord, PurchasedProxyRecord } from '../env'

function resolveCloudIconUrl(app: AppRecord): string | null {
  if (app.icon_url && !app.icon_url.startsWith('webcell-icon://')) return app.icon_url
  if (app.catalog_id) return getCatalogApp(app.catalog_id)?.icon ?? null
  return null
}

export async function pullFromCloud(): Promise<{
  apps: AppRecord[]
  spaces: SpaceRecord[]
  purchased_proxies: PurchasedProxyRecord[]
} | null> {
  const user = useAuthStore.getState().user
  if (!user || !supabase) return null

  const [appsRes, spacesRes, proxiesRes] = await Promise.all([
    supabase.from('installed_apps').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
    supabase.from('spaces').select('*').eq('user_id', user.id).order('position'),
    supabase.from('purchased_proxies').select('*').eq('user_id', user.id).order('created_at', { ascending: false })
  ])

  if (appsRes.error || spacesRes.error) {
    console.error('Sync pull failed', appsRes.error, spacesRes.error)
    return null
  }

  const apps: AppRecord[] = (appsRes.data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    url: row.url,
    icon_url: row.icon_url,
    catalog_id: row.catalog_id,
    catalog_revision: row.catalog_revision ?? null,
    space_id: row.space_id,
    user_id: row.user_id,
    proxy_mode: row.proxy_mode ?? 'none',
    proxy_server: row.proxy_server,
    proxy_port: row.proxy_port,
    proxy_username: row.proxy_username,
    proxy_password: row.proxy_password,
    proxy_purchase_id: row.proxy_purchase_id ?? null,
    lock_pin_hash: row.lock_pin_hash ?? null,
    fingerprint_profile: row.fingerprint_profile ?? null,
    window_preset: row.window_preset ?? 'desktop',
    window_width: row.window_width ?? 1280,
    window_height: row.window_height ?? 800,
    layout_configured: row.layout_configured ?? false,
    instance_number: row.instance_number ?? 1,
    last_opened: row.last_opened,
    created_at: row.created_at
  }))

  const spaces: SpaceRecord[] = (spacesRes.data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    icon: row.icon ?? '🗂️',
    color: row.color ?? '#6366f1',
    position: row.position ?? 0
  }))

  const purchased_proxies: PurchasedProxyRecord[] = (proxiesRes.data ?? []).map((row) => ({
    id: row.id,
    user_id: row.user_id,
    plan_id: row.plan_id,
    webshare_proxy_id: row.webshare_proxy_id ?? null,
    label: row.label,
    server: row.server,
    port: row.port,
    username: row.username,
    password: row.password,
    country: row.country,
    type: row.type,
    status: row.status,
    expires_at: row.expires_at,
    created_at: row.created_at
  }))

  return { apps, spaces, purchased_proxies }
}

export async function pushAppToCloud(app: AppRecord): Promise<void> {
  const user = useAuthStore.getState().user
  if (!user || !supabase) return

  await supabase.from('installed_apps').upsert({
    id: app.id,
    user_id: user.id,
    space_id: app.space_id,
    catalog_id: app.catalog_id,
    catalog_revision: app.catalog_revision,
    name: app.name,
    url: app.url,
    icon_url: resolveCloudIconUrl(app),
    proxy_mode: app.proxy_mode,
    proxy_server: app.proxy_server,
    proxy_port: app.proxy_port,
    proxy_username: app.proxy_username,
    proxy_password: app.proxy_password,
    proxy_purchase_id: app.proxy_purchase_id,
    lock_pin_hash: app.lock_pin_hash,
    fingerprint_profile: app.fingerprint_profile,
    window_preset: app.window_preset,
    window_width: app.window_width,
    window_height: app.window_height,
    layout_configured: app.layout_configured,
    instance_number: app.instance_number,
    last_opened: app.last_opened,
    created_at: app.created_at
  })
}

export async function pushProxyToCloud(proxy: PurchasedProxyRecord): Promise<void> {
  const user = useAuthStore.getState().user
  if (!user || !supabase) return

  await supabase.from('purchased_proxies').upsert({
    id: proxy.id,
    user_id: user.id,
    plan_id: proxy.plan_id,
    webshare_proxy_id: proxy.webshare_proxy_id,
    label: proxy.label,
    server: proxy.server,
    port: proxy.port,
    username: proxy.username,
    password: proxy.password,
    country: proxy.country,
    type: proxy.type,
    status: proxy.status,
    expires_at: proxy.expires_at,
    created_at: proxy.created_at
  })
}

export async function deleteAppFromCloud(appId: string): Promise<void> {
  const user = useAuthStore.getState().user
  if (!user || !supabase) return
  await supabase.from('installed_apps').delete().eq('id', appId).eq('user_id', user.id)
}

export async function pushSpaceToCloud(space: SpaceRecord): Promise<void> {
  const user = useAuthStore.getState().user
  if (!user || !supabase) return

  await supabase.from('spaces').upsert({
    id: space.id,
    user_id: user.id,
    name: space.name,
    icon: space.icon,
    color: space.color,
    position: space.position
  })
}

export async function deleteSpaceFromCloud(spaceId: string): Promise<void> {
  const user = useAuthStore.getState().user
  if (!user || !supabase) return
  await supabase.from('spaces').delete().eq('id', spaceId).eq('user_id', user.id)
}

export async function syncAllToCloud(
  apps: AppRecord[],
  spaces: SpaceRecord[],
  purchasedProxies: PurchasedProxyRecord[] = []
): Promise<void> {
  const user = useAuthStore.getState().user
  if (!user || !supabase) return

  for (const space of spaces) await pushSpaceToCloud(space)
  for (const proxy of purchasedProxies) await pushProxyToCloud(proxy)
  for (const app of apps) await pushAppToCloud(app)
}
