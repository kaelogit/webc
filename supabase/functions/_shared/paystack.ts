import { CURRENCY_CODE, toPaystackSubunit } from './pricing.ts'

const PAYSTACK_BASE = 'https://api.paystack.co'

export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
}

export function paystackSecret(): string {
  const key = Deno.env.get('PAYSTACK_SECRET_KEY')
  if (!key) throw new Error('PAYSTACK_SECRET_KEY not configured')
  return key
}

export function paystackCurrency(): string {
  return Deno.env.get('PAYSTACK_CURRENCY') ?? CURRENCY_CODE
}

/** Convert Naira to Paystack kobo (1 NGN = 100 kobo). */
export function toSubunit(amountMajor: number): number {
  return toPaystackSubunit(amountMajor)
}

export interface InitializePayload {
  email: string
  amount: number
  metadata?: Record<string, string>
  callback_url?: string
  plan?: string
}

export interface InitializeResult {
  authorization_url: string
  reference: string
}

export async function initializeTransaction(payload: InitializePayload): Promise<InitializeResult> {
  const res = await fetch(`${PAYSTACK_BASE}/transaction/initialize`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${paystackSecret()}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      email: payload.email,
      amount: payload.amount,
      currency: paystackCurrency(),
      metadata: payload.metadata,
      callback_url: payload.callback_url,
      ...(payload.plan ? { plan: payload.plan } : {})
    })
  })

  const json = await res.json()
  if (!json.status) {
    throw new Error(json.message ?? 'Paystack initialize failed')
  }

  return {
    authorization_url: json.data.authorization_url as string,
    reference: json.data.reference as string
  }
}

export async function verifyWebhookSignature(body: string, signature: string | null): Promise<boolean> {
  const secret = Deno.env.get('PAYSTACK_WEBHOOK_SECRET')
  if (!secret || !signature) return false

  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-512' },
    false,
    ['sign']
  )
  const mac = await crypto.subtle.sign('HMAC', key, encoder.encode(body))
  const hash = Array.from(new Uint8Array(mac))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
  return hash === signature
}
