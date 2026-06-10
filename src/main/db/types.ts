import type { AppStartupMode, ExternalLinkPolicy } from '../../shared/appSettings'
import { normalizeExternalLinkPolicy, normalizeStartupMode } from '../../shared/appSettings'

export type ProxyMode = 'none' | 'custom' | 'store'

export interface AppRecord {
  id: string
  name: string
  url: string
  icon_url: string | null
  catalog_id: string | null
  catalog_revision: number | null
  space_id: string | null
  user_id: string | null
  proxy_mode: ProxyMode
  proxy_server: string | null
  proxy_port: string | null
  proxy_username: string | null
  proxy_password: string | null
  proxy_purchase_id: string | null
  lock_pin_hash: string | null
  fingerprint_profile: string | null
  window_preset: 'vertical' | 'classic' | 'wide'
  window_width: number
  window_height: number
  layout_configured: boolean
  startup_mode: AppStartupMode
  external_link_policy: ExternalLinkPolicy
  instance_number: number
  last_opened: string | null
  created_at: string
  background_notify: boolean
}

export interface SpaceRecord {
  id: string
  name: string
  icon: string
  color: string
  position: number
}

export interface PurchasedProxyRecord {
  id: string
  user_id: string | null
  plan_id: string
  webshare_proxy_id: string | null
  label: string
  server: string
  port: string
  username: string
  password: string
  country: string
  type: 'residential' | 'datacenter'
  status: 'active' | 'expired'
  retail_price?: number | null
  expires_at: string | null
  created_at: string
}

export interface DatabaseFile {
  apps: AppRecord[]
  spaces: SpaceRecord[]
  purchased_proxies: PurchasedProxyRecord[]
}
