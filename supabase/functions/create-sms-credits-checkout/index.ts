import { corsHeaders, initializeTransaction, toSubunit } from '../_shared/paystack.ts'

const APP_URL = Deno.env.get('APP_URL') ?? 'https://webcell.app'

const PACKS: Record<string, { credits: number; price: number; label: string }> = {
  'sms-1': { credits: 1, price: 425, label: '1 SMS credit' },
  'sms-3': { credits: 3, price: 1200, label: '3 SMS credits' },
  'sms-5': { credits: 5, price: 1900, label: '5 SMS credits' },
  'sms-10': { credits: 10, price: 3200, label: '10 SMS credits' },
  'sms-15': { credits: 15, price: 4600, label: '15 SMS credits' }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const { userId, email, packId } = await req.json()
    if (!userId || !email || !packId) {
      return new Response(JSON.stringify({ error: 'userId, email, and packId required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    const pack = PACKS[String(packId)]
    if (!pack) {
      return new Response(JSON.stringify({ error: 'Invalid packId' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    const result = await initializeTransaction({
      email,
      amount: toSubunit(pack.price),
      metadata: {
        user_id: String(userId),
        purchase_type: 'sms_credits',
        pack_id: String(packId),
        credits: String(pack.credits),
        product_label: pack.label
      },
      callback_url: `${APP_URL}/sms-store?success=1`
    })

    return new Response(JSON.stringify({ url: result.authorization_url, amount: pack.price, credits: pack.credits }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})
