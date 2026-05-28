import { disableAutoReplaceForPlan } from '../_shared/webshare.ts'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
}

/**
 * One-time owner setup: disable Webshare auto-replace on all plans.
 * Run once after connecting WEBSHARE_API_KEY — keeps sold customer IPs static.
 *
 * POST with Authorization: Bearer <SUPABASE_SERVICE_ROLE_KEY>
 */
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })

  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405, headers: cors })
  }

  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const auth = req.headers.get('Authorization')?.replace('Bearer ', '')
  if (!serviceKey || auth !== serviceKey) {
    return new Response(JSON.stringify({ error: 'Unauthorized — service role required' }), {
      status: 401,
      headers: { ...cors, 'Content-Type': 'application/json' }
    })
  }

  const webshareKey = Deno.env.get('WEBSHARE_API_KEY')
  if (!webshareKey) {
    return new Response(JSON.stringify({ error: 'WEBSHARE_API_KEY not configured' }), {
      status: 503,
      headers: { ...cors, 'Content-Type': 'application/json' }
    })
  }

  const dcPlanId = Deno.env.get('WEBSHARE_DATACENTER_PLAN_ID')
  const resPlanId = Deno.env.get('WEBSHARE_RESIDENTIAL_PLAN_ID')
  const results: Record<string, WebshareProxyConfig | { error: string }> = {}

  try {
    if (dcPlanId) {
      results[`datacenter:${dcPlanId}`] = await disableAutoReplaceForPlan(webshareKey, dcPlanId)
    } else {
      results.default = await disableAutoReplaceForPlan(webshareKey)
    }

    if (resPlanId) {
      results[`residential:${resPlanId}`] = await disableAutoReplaceForPlan(webshareKey, resPlanId)
    }

    return new Response(
      JSON.stringify({
        ok: true,
        message: 'Auto-replace disabled on all configured plans. Sold IPs will stay static until you replace them manually.',
        results
      }),
      { headers: { ...cors, 'Content-Type': 'application/json' } }
    )
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...cors, 'Content-Type': 'application/json' }
    })
  }
})
