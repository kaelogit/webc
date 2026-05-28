/**
 * Webshare API helpers for Supabase Edge Functions.
 * Docs: https://apidocs.webshare.io
 */

import { retailPriceNgn } from './pricing.ts'

export interface WebshareProxy {
  id: string
  username: string
  password: string
  proxy_address: string
  port: number
  valid: boolean
  country_code: string
  city_name?: string
}

export interface WebshareListResponse {
  count: number
  results: WebshareProxy[]
}

export interface ProxyListing {
  id: string
  planId: string
  type: 'residential' | 'datacenter'
  country: string
  countryName: string
  city: string | null
  maskedAddress: string
  price: number
  accessDays: number
  bandwidth: string
}

const BASE = 'https://proxy.webshare.io/api/v2'

const COUNTRY_NAMES: Record<string, string> = {
  US: 'United States',
  GB: 'United Kingdom',
  DE: 'Germany',
  FR: 'France',
  CA: 'Canada',
  NL: 'Netherlands',
  AU: 'Australia',
  JP: 'Japan',
  IN: 'India',
  BR: 'Brazil',
  SG: 'Singapore'
}

export async function fetchWebshareProxies(
  apiKey: string,
  opts: { mode: 'direct' | 'backbone'; country?: string; planId?: string }
): Promise<WebshareProxy[]> {
  const params = new URLSearchParams({
    mode: opts.mode,
    page: '1',
    page_size: '100',
    valid: 'true'
  })
  if (opts.country && opts.country !== 'Mixed') {
    params.set('country_code__in', opts.country === 'UK' ? 'GB' : opts.country)
  }
  if (opts.planId) params.set('plan_id', opts.planId)

  const res = await fetch(`${BASE}/proxy/list/?${params}`, {
    headers: { Authorization: `Token ${apiKey}` }
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Webshare API error ${res.status}: ${text}`)
  }

  const data = (await res.json()) as WebshareListResponse
  return data.results.filter((p) => p.valid)
}

export function maskProxyAddress(address: string): string {
  const parts = address.split('.')
  if (parts.length === 4) return `${parts[0]}.***.***.${parts[3]}`
  return `${address.slice(0, 6)}…`
}

export function countryDisplayName(code: string): string {
  return COUNTRY_NAMES[code.toUpperCase()] ?? code
}

export function planIdForProxy(type: 'datacenter' | 'residential', countryCode: string): string {
  if (type === 'datacenter') return 'datacenter-us-1'
  const cc = countryCode.toUpperCase()
  if (cc === 'GB' || cc === 'UK') return 'residential-uk-1'
  return 'residential-us-1'
}


export function retailPrice(planId: string): number {
  return retailPriceNgn(planId)
}

export function accessDaysForPlan(_planId: string): number {
  return 30
}

export interface WebshareProxyConfig {
  auto_replace_invalid_proxies: boolean
  auto_replace_low_country_confidence_proxies: boolean
  auto_replace_out_of_rotation_proxies: boolean
  auto_replace_failed_site_check_proxies: boolean
}

/** Disable all auto-replace flags so sold IPs stay static until YOU replace them */
export async function disableAutoReplaceForPlan(
  apiKey: string,
  planId?: string
): Promise<WebshareProxyConfig> {
  const url = planId
    ? `${BASE}/proxy/config/?plan_id=${encodeURIComponent(planId)}`
    : `${BASE}/proxy/config/`

  const res = await fetch(url, {
    method: 'PATCH',
    headers: {
      Authorization: `Token ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      auto_replace_invalid_proxies: false,
      auto_replace_low_country_confidence_proxies: false,
      auto_replace_out_of_rotation_proxies: false,
      auto_replace_failed_site_check_proxies: false
    })
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Webshare config update ${res.status}: ${text}`)
  }

  return (await res.json()) as WebshareProxyConfig
}

export function bandwidthForType(type: 'datacenter' | 'residential'): string {
  return type === 'datacenter' ? 'Shared pool · 250 GB/mo' : 'Shared pool · 250 GB/mo'
}

export function proxyToListing(
  proxy: WebshareProxy,
  type: 'datacenter' | 'residential'
): ProxyListing {
  const planId = planIdForProxy(type, proxy.country_code)
  return {
    id: proxy.id,
    planId,
    type,
    country: proxy.country_code,
    countryName: countryDisplayName(proxy.country_code),
    city: proxy.city_name ?? null,
    maskedAddress: maskProxyAddress(proxy.proxy_address),
    price: retailPrice(planId),
    accessDays: accessDaysForPlan(planId),
    bandwidth: bandwidthForType(type)
  }
}

export function planToWebshareMode(planId: string): {
  mode: 'direct' | 'backbone'
  country: string
  type: 'datacenter' | 'residential'
  label: string
} {
  if (planId.includes('datacenter')) {
    return { mode: 'direct', country: 'US', type: 'datacenter', label: 'US Datacenter' }
  }
  if (planId.includes('uk')) {
    return { mode: 'backbone', country: 'UK', type: 'residential', label: 'UK Residential' }
  }
  return { mode: 'backbone', country: 'US', type: 'residential', label: 'US Residential' }
}

const BASE_V3 = 'https://proxy.webshare.io/api/v3'

export interface WebshareReplacementJob {
  id: number
  state: string
  proxies_removed?: number
  proxies_added?: number
  error?: string | null
}

/** Replace one specific IP on Webshare (uses manual replacement quota) */
export async function replaceProxyByAddress(
  apiKey: string,
  ipAddress: string,
  countryCode: string,
  websharePlanId?: string
): Promise<WebshareReplacementJob> {
  const url = websharePlanId
    ? `${BASE_V3}/proxy/replace/?plan_id=${encodeURIComponent(websharePlanId)}`
    : `${BASE_V3}/proxy/replace/`

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Token ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      to_replace: { type: 'ip_address', ip_addresses: [ipAddress] },
      replace_with: [{ type: 'country', country_code: countryCode, count: 1 }],
      dry_run: false
    })
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Webshare replace ${res.status}: ${text}`)
  }

  return (await res.json()) as WebshareReplacementJob
}

export async function pollReplacementJob(
  apiKey: string,
  jobId: number,
  websharePlanId?: string,
  maxAttempts = 20
): Promise<WebshareReplacementJob> {
  const url = websharePlanId
    ? `${BASE_V3}/proxy/replace/${jobId}/?plan_id=${encodeURIComponent(websharePlanId)}`
    : `${BASE_V3}/proxy/replace/${jobId}/`

  for (let i = 0; i < maxAttempts; i++) {
    const res = await fetch(url, { headers: { Authorization: `Token ${apiKey}` } })
    if (!res.ok) throw new Error(`Webshare replace poll ${res.status}`)
    const job = (await res.json()) as WebshareReplacementJob
    if (job.state === 'completed' || job.state === 'failed') return job
    await new Promise((r) => setTimeout(r, 1500))
  }

  throw new Error('Replacement timed out')
}

export async function findProxyByAddress(
  apiKey: string,
  ipAddress: string,
  mode: 'direct' | 'backbone',
  websharePlanId?: string
): Promise<WebshareProxy | undefined> {
  const pool = await fetchWebshareProxies(apiKey, { mode, planId: websharePlanId })
  return pool.find((p) => p.proxy_address === ipAddress)
}

