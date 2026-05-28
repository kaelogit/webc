import { PROXY_RETAIL_PRICES, PROXY_WHOLESALE_NGN, retailPriceNgn } from './pricing'

export { formatPrice, PREMIUM_MONTHLY_PRICE, CURRENCY_CODE, CURRENCY_SYMBOL } from './pricing'

export interface ProxyPlan {
  id: string
  name: string
  description: string
  price: number
  wholesaleCost: number
  accessDays: number
  type: 'residential' | 'datacenter'
  country: string
  bandwidth: string
}

/** Public catalog row — no credentials until purchased */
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

/** One-time purchase — no Paystack auto-renew */
export const PROXY_ACCESS_DAYS = 30

/** Customer must report dead proxies within this window for a free swap */
export const PROXY_REPLACEMENT_HOURS = 4

export const PROXY_SUPPORT_EMAIL = 'support@webcell.app'

export const COUNTRY_NAMES: Record<string, string> = {
  US: 'United States',
  GB: 'United Kingdom',
  UK: 'United Kingdom',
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

export const PROXY_PLANS: ProxyPlan[] = [
  {
    id: 'datacenter-us-1',
    name: 'US Datacenter',
    description: 'Dedicated US datacenter IP · 30 days · one-time payment',
    price: PROXY_RETAIL_PRICES['datacenter-us-1'],
    wholesaleCost: PROXY_WHOLESALE_NGN['datacenter-us-1'],
    accessDays: PROXY_ACCESS_DAYS,
    type: 'datacenter',
    country: 'US',
    bandwidth: 'Shared pool · 250 GB/mo'
  },
  {
    id: 'residential-us-1',
    name: 'US Residential',
    description: 'Dedicated US residential IP · 30 days · one-time payment',
    price: PROXY_RETAIL_PRICES['residential-us-1'],
    wholesaleCost: PROXY_WHOLESALE_NGN['residential-us-1'],
    accessDays: PROXY_ACCESS_DAYS,
    type: 'residential',
    country: 'US',
    bandwidth: 'Shared pool · 250 GB/mo'
  },
  {
    id: 'residential-uk-1',
    name: 'UK Residential',
    description: 'Dedicated UK residential IP · 30 days · one-time payment',
    price: PROXY_RETAIL_PRICES['residential-uk-1'],
    wholesaleCost: PROXY_WHOLESALE_NGN['residential-uk-1'],
    accessDays: PROXY_ACCESS_DAYS,
    type: 'residential',
    country: 'UK',
    bandwidth: 'Shared pool · 250 GB/mo'
  }
]

export function getProxyMargin(plan: ProxyPlan): number {
  return plan.price - plan.wholesaleCost
}

export function getProxyPlan(id: string): ProxyPlan | undefined {
  return PROXY_PLANS.find((p) => p.id === id)
}

export function retailPrice(planId: string): number {
  return retailPriceNgn(planId)
}

export function accessDaysForPlan(planId: string): number {
  return getProxyPlan(planId)?.accessDays ?? PROXY_ACCESS_DAYS
}

export function maskProxyAddress(address: string): string {
  const parts = address.split('.')
  if (parts.length === 4) return `${parts[0]}.***.***.${parts[3]}`
  if (address.includes(':')) {
    const head = address.slice(0, Math.min(6, address.length))
    return `${head}…`
  }
  return `${address.slice(0, 4)}***`
}

export function countryDisplayName(code: string): string {
  const normalized = code === 'UK' ? 'GB' : code.toUpperCase()
  return COUNTRY_NAMES[normalized] ?? COUNTRY_NAMES[code] ?? code
}

export { countryFlagEmoji as countryFlag, countryFlagUrl } from './countryFlags'

export function planIdForProxy(type: 'datacenter' | 'residential', countryCode: string): string {
  if (type === 'datacenter') return 'datacenter-us-1'
  const cc = countryCode.toUpperCase()
  if (cc === 'GB' || cc === 'UK') return 'residential-uk-1'
  return 'residential-us-1'
}

export function supportMailto(proxyId: string, label: string): string {
  const subject = encodeURIComponent(`Proxy replacement request · ${label}`)
  const body = encodeURIComponent(
    `Hi WebCell support,\n\nMy proxy is not working.\n\nProxy ID: ${proxyId}\nLabel: ${label}\n\nPurchased within the last ${PROXY_REPLACEMENT_HOURS} hours.\n\nPlease replace it.\n`
  )
  return `mailto:${PROXY_SUPPORT_EMAIL}?subject=${subject}&body=${body}`
}
