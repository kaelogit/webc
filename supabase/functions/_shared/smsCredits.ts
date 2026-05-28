export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
}

/** Retail anchor — matches sms-1 pack (₦425). Keep in sync with src/shared/smsCredits.ts */
export const SMS_CREDIT_VALUE_NGN = 425
export const SMS_USD_NGN = Number(Deno.env.get('SMS_USD_NGN') ?? '1600')
export const SMS_FX_BUFFER = 1.05
export const SMS_MARGIN = 1.25
export const SMS_MIN_CREDITS = 1
export const SMS_MAX_CREDITS = 10
export const SMS_ACTIVATION_MINUTES = 20
export const SMS_CANCEL_AFTER_MINUTES = 2

export function wholesaleUsdToCredits(usd: number): number {
  if (!Number.isFinite(usd) || usd <= 0) return SMS_MIN_CREDITS
  const wholesaleNgn = usd * SMS_USD_NGN * SMS_FX_BUFFER
  const credits = Math.ceil((wholesaleNgn * SMS_MARGIN) / SMS_CREDIT_VALUE_NGN)
  return Math.max(SMS_MIN_CREDITS, Math.min(credits, SMS_MAX_CREDITS))
}

export function activationTimestamps(now = new Date()): {
  cancel_available_at: string
  expires_at: string
} {
  const cancelAt = new Date(now.getTime() + SMS_CANCEL_AFTER_MINUTES * 60_000)
  const expiresAt = new Date(now.getTime() + SMS_ACTIVATION_MINUTES * 60_000)
  return {
    cancel_available_at: cancelAt.toISOString(),
    expires_at: expiresAt.toISOString()
  }
}
