import { wholesaleUsdToCredits } from './smsCredits.ts'

const BASE = 'https://5sim.net/v1'

export interface FiveSimOrder {
  id: number
  phone: string
  operator: string
  product: string
  price: number
  status: string
  expires: string
  sms?: Array<{ created_at: string; date: string; sender: string; text: string; code: string }> | null
  created_at: string
  country: string
}

export interface CountryOffer {
  country: string
  costUsd: number
  count: number
}

export function fivesimKey(): string {
  const key = Deno.env.get('FIVESIM_API_KEY')
  if (!key) throw new Error('FIVESIM_API_KEY not configured on server')
  return key
}

async function fivesimFetch<T>(path: string, token?: string, init?: RequestInit): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(`${BASE}${path}`, { ...init, headers: { ...headers, ...init?.headers } })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`5sim ${res.status}: ${text.slice(0, 200)}`)
  }
  return res.json() as Promise<T>
}

export async function getServiceCountryOffers(service: string): Promise<CountryOffer[]> {
  const data = await fivesimFetch<Record<string, Record<string, Record<string, { cost?: number; count?: number }>>>>(
    `/guest/prices?product=${encodeURIComponent(service)}`
  )
  const productNode = data[service] ?? data
  if (!productNode || typeof productNode !== 'object') return []

  const offers: CountryOffer[] = []
  for (const [country, operators] of Object.entries(productNode)) {
    if (typeof operators !== 'object' || operators === null) continue
    let minCost = Infinity
    let totalCount = 0
    for (const op of Object.values(operators)) {
      const cost = op?.cost ?? Infinity
      const count = op?.count ?? 0
      if (cost < minCost) minCost = cost
      totalCount += count
    }
    if (minCost !== Infinity && totalCount > 0) {
      offers.push({ country, costUsd: minCost, count: totalCount })
    }
  }
  return offers
}

export async function getCountryProductPrice(country: string, service: string): Promise<{ costUsd: number; count: number } | null> {
  const data = await fivesimFetch<Record<string, { Price?: number; Qty?: number }>>(
    `/guest/products/${encodeURIComponent(country)}/any`
  )
  const entry = data[service]
  if (!entry?.Price || !entry.Qty) return null
  return { costUsd: entry.Price, count: entry.Qty }
}

export async function buyActivation(country: string, service: string): Promise<FiveSimOrder> {
  const token = fivesimKey()
  return fivesimFetch<FiveSimOrder>(
    `/user/buy/activation/${encodeURIComponent(country)}/any/${encodeURIComponent(service)}`,
    token,
    { method: 'GET' }
  )
}

export async function checkOrder(orderId: number): Promise<FiveSimOrder> {
  const token = fivesimKey()
  return fivesimFetch<FiveSimOrder>(`/user/check/${orderId}`, token)
}

export async function cancelOrder(orderId: number): Promise<{ status: string }> {
  const token = fivesimKey()
  return fivesimFetch<{ status: string }>(`/user/cancel/${orderId}`, token, { method: 'GET' })
}

export async function finishOrder(orderId: number): Promise<{ status: string }> {
  const token = fivesimKey()
  return fivesimFetch<{ status: string }>(`/user/finish/${orderId}`, token, { method: 'GET' })
}

export const SMS_SERVICE_NAMES: Record<string, string> = {
  instagram: 'Instagram',
  facebook: 'Facebook',
  whatsapp: 'WhatsApp',
  telegram: 'Telegram',
  google: 'Google',
  twitter: 'Twitter / X',
  tiktok: 'TikTok',
  discord: 'Discord',
  snapchat: 'Snapchat',
  microsoft: 'Microsoft',
  apple: 'Apple',
  amazon: 'Amazon',
  ebay: 'eBay',
  paypal: 'PayPal',
  uber: 'Uber',
  tinder: 'Tinder',
  linkedin: 'LinkedIn',
  yahoo: 'Yahoo',
  viber: 'Viber',
  other: 'Other'
}

export const SMS_COUNTRY_NAMES: Record<string, string> = {
  usa: 'United States',
  england: 'United Kingdom',
  russia: 'Russia',
  ukraine: 'Ukraine',
  india: 'India',
  indonesia: 'Indonesia',
  nigeria: 'Nigeria',
  philippines: 'Philippines',
  germany: 'Germany',
  france: 'France',
  canada: 'Canada',
  brazil: 'Brazil',
  mexico: 'Mexico',
  spain: 'Spain',
  italy: 'Italy',
  netherlands: 'Netherlands',
  poland: 'Poland',
  turkey: 'Turkey',
  vietnam: 'Vietnam',
  thailand: 'Thailand',
  malaysia: 'Malaysia',
  kenya: 'Kenya',
  ghana: 'Ghana',
  southafrica: 'South Africa',
  australia: 'Australia',
  japan: 'Japan',
  china: 'China',
  hongkong: 'Hong Kong',
  singapore: 'Singapore'
}

export function serviceDisplayName(id: string): string {
  return SMS_SERVICE_NAMES[id] ?? id.charAt(0).toUpperCase() + id.slice(1)
}

export function countryDisplayName(slug: string): string {
  return SMS_COUNTRY_NAMES[slug] ?? slug.charAt(0).toUpperCase() + slug.slice(1)
}

export const SMS_POPULAR_SERVICES = [
  'instagram',
  'facebook',
  'whatsapp',
  'telegram',
  'google',
  'twitter',
  'tiktok',
  'discord',
  'snapchat',
  'microsoft',
  'apple',
  'amazon',
  'ebay',
  'paypal',
  'uber',
  'tinder',
  'linkedin',
  'yahoo',
  'viber',
  'other'
]

export interface ServiceCatalogEntry {
  id: string
  name: string
  stock: number
  credits: number
  minPriceUsd: number
}

type GuestPricesTree = Record<string, Record<string, Record<string, { cost?: number; count?: number }>>>

let servicesCatalogCache: { fetchedAt: number; services: ServiceCatalogEntry[] } | null = null
const CATALOG_TTL_MS = 30 * 60 * 1000

/** Full 5sim catalog (~1000+ services). Cached 30 min per edge instance. */
export async function getAllServicesCatalog(): Promise<ServiceCatalogEntry[]> {
  if (servicesCatalogCache && Date.now() - servicesCatalogCache.fetchedAt < CATALOG_TTL_MS) {
    return servicesCatalogCache.services
  }

  const data = await fivesimFetch<GuestPricesTree>('/guest/prices')

  const aggregated = new Map<string, { minCost: number; stock: number }>()
  for (const countryNode of Object.values(data)) {
    if (!countryNode || typeof countryNode !== 'object') continue
    for (const [product, operators] of Object.entries(countryNode)) {
      if (!operators || typeof operators !== 'object') continue
      let minCost = Infinity
      let stock = 0
      for (const op of Object.values(operators)) {
        const cost = op?.cost ?? Infinity
        const count = op?.count ?? 0
        if (cost < minCost) minCost = cost
        stock += count
      }
      if (minCost === Infinity || stock <= 0) continue
      const existing = aggregated.get(product)
      if (!existing) aggregated.set(product, { minCost, stock })
      else {
        existing.minCost = Math.min(existing.minCost, minCost)
        existing.stock += stock
      }
    }
  }

  const popularRank = new Map(SMS_POPULAR_SERVICES.map((id, index) => [id, index]))
  const services: ServiceCatalogEntry[] = []
  for (const [id, { minCost, stock }] of aggregated) {
    services.push({
      id,
      name: serviceDisplayName(id),
      stock,
      credits: wholesaleUsdToCredits(minCost),
      minPriceUsd: minCost
    })
  }

  services.sort((a, b) => {
    const ar = popularRank.get(a.id) ?? 9999
    const br = popularRank.get(b.id) ?? 9999
    if (ar !== br) return ar - br
    return a.name.localeCompare(b.name)
  })

  servicesCatalogCache = { fetchedAt: Date.now(), services }
  return services
}

export function extractSmsCode(order: FiveSimOrder): { code: string | null; text: string | null } {
  const sms = order.sms
  if (!sms || !Array.isArray(sms) || sms.length === 0) return { code: null, text: null }
  const latest = sms[sms.length - 1]
  return { code: latest.code || null, text: latest.text || null }
}
