import { retailPrice, accessDaysForPlan } from '../_shared/webshare.ts'
import { corsHeaders, initializeTransaction, toSubunit } from '../_shared/paystack.ts'

const APP_URL = Deno.env.get('APP_URL') ?? 'https://webcell.app'

const PLAN_LABELS: Record<string, string> = {
  'datacenter-us-1': 'US Datacenter Proxy',
  'residential-us-1': 'US Residential Proxy',
  'residential-uk-1': 'UK Residential Proxy'
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const { userId, email, planId, webshareProxyId } = await req.json()
    if (!userId || !email || !planId || !webshareProxyId) {
      return new Response(JSON.stringify({ error: 'userId, email, planId, and webshareProxyId required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    const amount = retailPrice(planId)
    const accessDays = accessDaysForPlan(planId)
    const label = PLAN_LABELS[planId] ?? 'Proxy access'

    const result = await initializeTransaction({
      email,
      amount: toSubunit(amount),
      metadata: {
        user_id: String(userId),
        plan_id: String(planId),
        webshare_proxy_id: String(webshareProxyId),
        purchase_type: 'proxy_addon',
        product_label: label,
        access_days: String(accessDays)
      },
      callback_url: `${APP_URL}/proxy-store?success=1`
    })

    return new Response(JSON.stringify({ url: result.authorization_url, amount }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})
