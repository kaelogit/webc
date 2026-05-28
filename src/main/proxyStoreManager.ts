import {
  getPurchasedProxy,
  getPurchasedProxies,
  expirePurchasedProxies,
  type PurchasedProxyRecord
} from './db'
import { isProxyActive } from '../shared/proxyExpiry'
import type { ProxyListing } from '../shared/proxyStore'

/** Shop inventory comes from Supabase `list-proxy-inventory` (Webshare). No local demo pool. */
export function listProxyInventory(): ProxyListing[] {
  expirePurchasedProxies()
  return []
}

export function provisionProxy(
  _planId: string,
  _userId?: string,
  _webshareProxyId?: string
): PurchasedProxyRecord {
  throw new Error('PROXY_CLOUD_REQUIRED')
}

export function listAvailableProxies(): PurchasedProxyRecord[] {
  expirePurchasedProxies()
  return getPurchasedProxies().filter((p) => isProxyActive(p))
}

export function getProxyForApp(purchaseId: string | null): PurchasedProxyRecord | undefined {
  expirePurchasedProxies()
  if (!purchaseId) return undefined
  const proxy = getPurchasedProxy(purchaseId)
  if (!proxy || !isProxyActive(proxy)) return undefined
  return proxy
}
