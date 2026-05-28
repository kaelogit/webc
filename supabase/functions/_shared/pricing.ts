/** Customer-facing prices — Nigerian Naira (Paystack). Keep in sync with src/shared/pricing.ts */
export const CURRENCY_CODE = 'NGN'

export const PREMIUM_MONTHLY_PRICE = 8000

export const PROXY_RETAIL_PRICES: Record<string, number> = {
  'datacenter-us-1': 2000,
  'residential-us-1': 3500,
  'residential-uk-1': 3500
}

export function toPaystackSubunit(amountNaira: number): number {
  return Math.round(amountNaira * 100)
}

export function retailPriceNgn(planId: string): number {
  return PROXY_RETAIL_PRICES[planId] ?? PROXY_RETAIL_PRICES['datacenter-us-1']
}
