/** Customer-facing prices — Nigerian Naira (Paystack). */
export const CURRENCY_CODE = 'NGN' as const
export const CURRENCY_SYMBOL = '₦'

/** WebCell Premium — monthly subscription */
export const PREMIUM_MONTHLY_PRICE = 8000

/** Retail proxy prices (one-time, 30-day access) */
export const PROXY_RETAIL_PRICES: Record<string, number> = {
  'datacenter-us-1': 2000,
  'residential-us-1': 3500,
  'residential-uk-1': 3500
}

/** SMS credit packs — one-time Paystack purchase */
export const SMS_CREDIT_PACKS = [
  { id: 'sms-1', credits: 1, price: 425, label: '1 credit' },
  { id: 'sms-3', credits: 3, price: 1200, label: '3 credits' },
  { id: 'sms-5', credits: 5, price: 1900, label: '5 credits' },
  { id: 'sms-10', credits: 10, price: 3200, label: '10 credits' },
  { id: 'sms-15', credits: 15, price: 4600, label: '15 credits' }
] as const

export function smsPackPrice(packId: string): number {
  return SMS_CREDIT_PACKS.find((p) => p.id === packId)?.price ?? 425
}

export function smsPackCredits(packId: string): number {
  return SMS_CREDIT_PACKS.find((p) => p.id === packId)?.credits ?? 1
}

/** Estimated wholesale cost per sale in NGN (for margin docs; you pay Webshare in USD). */
export const PROXY_WHOLESALE_NGN: Record<string, number> = {
  'datacenter-us-1': 50,
  'residential-us-1': 500,
  'residential-uk-1': 500
}

export function formatPrice(amount: number): string {
  const rounded = Math.round(amount)
  return `${CURRENCY_SYMBOL}${rounded.toLocaleString('en-NG')}`
}

/** Paystack charges in kobo (1 NGN = 100 kobo). */
export function toPaystackSubunit(amountNaira: number): number {
  return Math.round(amountNaira * 100)
}

export function retailPriceNgn(planId: string): number {
  return PROXY_RETAIL_PRICES[planId] ?? PROXY_RETAIL_PRICES['datacenter-us-1']
}
