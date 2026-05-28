import { SMS_CREDIT_PACKS, formatPrice } from './pricing'
import { wholesaleUsdToCredits } from './smsCredits'

export { formatPrice, SMS_CREDIT_PACKS } from './pricing'
export {
  wholesaleUsdToCredits,
  SMS_ACTIVATION_MINUTES,
  SMS_CANCEL_AFTER_MINUTES,
  SMS_MIN_CREDITS,
  SMS_MAX_CREDITS
} from './smsCredits'

export interface SmsCreditPack {
  id: string
  credits: number
  price: number
  label: string
}

export interface SmsServiceListing {
  id: string
  name: string
  stock: number
  credits: number
  minPriceUsd: number
}

export interface SmsCountryListing {
  country: string
  countryName: string
  stock: number
  credits: number
  priceUsd: number
}

export interface SmsActivation {
  id: string
  user_id: string
  service: string
  service_name: string
  country: string
  country_name: string
  phone: string | null
  fivesim_order_id: number | null
  sms_code: string | null
  sms_text: string | null
  credits_charged: number
  wholesale_usd: number | null
  status: 'pending' | 'completed' | 'cancelled' | 'expired'
  cancel_available_at: string
  expires_at: string
  created_at: string
  completed_at: string | null
  cancelled_at: string | null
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
] as const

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
  singapore: 'Singapore',
  colombia: 'Colombia',
  argentina: 'Argentina',
  portugal: 'Portugal',
  sweden: 'Sweden',
  norway: 'Norway',
  denmark: 'Denmark',
  finland: 'Finland',
  ireland: 'Ireland',
  israel: 'Israel',
  egypt: 'Egypt',
  morocco: 'Morocco',
  pakistan: 'Pakistan',
  bangladesh: 'Bangladesh',
  kazakhstan: 'Kazakhstan',
  romania: 'Romania',
  czech: 'Czech Republic',
  austria: 'Austria',
  belgium: 'Belgium',
  switzerland: 'Switzerland'
}

/** Countries pinned to top of picker */
export const SMS_PRIORITY_COUNTRIES = [
  'usa',
  'england',
  'canada',
  'germany',
  'france',
  'india',
  'indonesia',
  'nigeria',
  'philippines',
  'brazil'
]

export function smsServiceName(id: string): string {
  return SMS_SERVICE_NAMES[id] ?? id.charAt(0).toUpperCase() + id.slice(1)
}

export function smsCountryName(slug: string): string {
  return SMS_COUNTRY_NAMES[slug] ?? slug.charAt(0).toUpperCase() + slug.slice(1)
}

export { countryFlagEmoji as smsCountryFlag, countryFlagUrl, fivesimSlugToIso } from './countryFlags'

export function sortCountries(list: SmsCountryListing[]): SmsCountryListing[] {
  return [...list].sort((a, b) => {
    const ai = SMS_PRIORITY_COUNTRIES.indexOf(a.country)
    const bi = SMS_PRIORITY_COUNTRIES.indexOf(b.country)
    if (ai !== -1 || bi !== -1) {
      if (ai === -1) return 1
      if (bi === -1) return -1
      return ai - bi
    }
    return a.countryName.localeCompare(b.countryName)
  })
}

export function creditsLabel(credits: number): string {
  return credits === 1 ? '1 credit' : `${credits} credits`
}

export function packPerCredit(pack: SmsCreditPack): number {
  return Math.round(pack.price / pack.credits)
}

export { wholesaleUsdToCredits as computeCreditsForUsd }
