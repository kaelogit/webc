import { createClient } from '@supabase/supabase-js'
import { fetchWebshareProxies, proxyToListing, type ProxyListing } from '../_shared/webshare.ts'
import { expireStalePurchasedProxies } from '../_shared/proxyExpiry.ts'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })

  if (req.method !== 'GET' && req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405, headers: cors })
  }

  const webshareKey = Deno.env.get('WEBSHARE_API_KEY')
  if (!webshareKey) {
    return new Response(JSON.stringify({ error: 'WEBSHARE_API_KEY not configured on server' }), {
      status: 503,
      headers: { ...cors, 'Content-Type': 'application/json' }
    })
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  )

  try {
    await expireStalePurchasedProxies(supabase)

    const { data: assignedRows } = await supabase
      .from('purchased_proxies')
      .select('webshare_proxy_id')
      .eq('status', 'active')
      .not('webshare_proxy_id', 'is', null)

    const assignedIds = new Set((assignedRows ?? []).map((r) => r.webshare_proxy_id as string))

    const dcPlanId = Deno.env.get('WEBSHARE_DATACENTER_PLAN_ID') ?? undefined
    const resPlanId = Deno.env.get('WEBSHARE_RESIDENTIAL_PLAN_ID') ?? undefined

    const [datacenterPool, residentialPool] = await Promise.all([
      fetchWebshareProxies(webshareKey, { mode: 'direct', planId: dcPlanId }),
      fetchWebshareProxies(webshareKey, { mode: 'backbone', planId: resPlanId })
    ])

    const listings: ProxyListing[] = []

    for (const proxy of datacenterPool) {
      if (!assignedIds.has(proxy.id)) {
        listings.push(proxyToListing(proxy, 'datacenter'))
      }
    }

    for (const proxy of residentialPool) {
      if (!assignedIds.has(proxy.id)) {
        listings.push(proxyToListing(proxy, 'residential'))
      }
    }

    listings.sort((a, b) => {
      if (a.country !== b.country) return a.country.localeCompare(b.country)
      if ((a.city ?? '') !== (b.city ?? '')) return (a.city ?? '').localeCompare(b.city ?? '')
      return a.type.localeCompare(b.type)
    })

    return new Response(JSON.stringify({ listings, total: listings.length }), {
      headers: { ...cors, 'Content-Type': 'application/json' }
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...cors, 'Content-Type': 'application/json' }
    })
  }
})
