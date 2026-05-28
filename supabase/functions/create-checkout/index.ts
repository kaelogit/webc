import { corsHeaders, initializeTransaction, toSubunit } from '../_shared/paystack.ts'
import { PREMIUM_MONTHLY_PRICE } from '../_shared/pricing.ts'

const APP_URL = Deno.env.get('APP_URL') ?? 'https://webcell.app'
const PREMIUM_AMOUNT = Number(Deno.env.get('PAYSTACK_PREMIUM_AMOUNT') ?? String(PREMIUM_MONTHLY_PRICE))
const PLAN_CODE = Deno.env.get('PAYSTACK_PLAN_CODE')

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405, headers: corsHeaders })
  }

  try {
    const { userId, email } = await req.json()
    if (!userId || !email) {
      return new Response(JSON.stringify({ error: 'userId and email required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    const result = await initializeTransaction({
      email,
      amount: toSubunit(PREMIUM_AMOUNT),
      ...(PLAN_CODE ? { plan: PLAN_CODE } : {}),
      metadata: {
        user_id: String(userId),
        purchase_type: 'premium'
      },
      callback_url: `${APP_URL}/upgrade/success`
    })

    return new Response(JSON.stringify({ url: result.authorization_url }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})
