import { createClient } from '@supabase/supabase-js'
import { fetchWebshareProxies, planToWebshareMode, retailPrice, accessDaysForPlan } from '../_shared/webshare.ts'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: cors })
  }

  if (req.method !== 'POST') {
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
    const authHeader = req.headers.get('Authorization')
    let userId: string | null = null

    if (authHeader) {
      const token = authHeader.replace('Bearer ', '')
      const { data: userData } = await supabase.auth.getUser(token)
      userId = userData.user?.id ?? null
    }

    const body = await req.json()
    const planId = body.planId as string
    const webshareProxyId = body.webshareProxyId as string | undefined
    const overrideUserId = body.userId as string | undefined

    if (!planId) {
      return new Response(JSON.stringify({ error: 'planId required' }), {
        status: 400,
        headers: { ...cors, 'Content-Type': 'application/json' }
      })
    }

    const targetUserId = overrideUserId ?? userId
    if (!targetUserId) {
      return new Response(JSON.stringify({ error: 'Not authenticated' }), {
        status: 401,
        headers: { ...cors, 'Content-Type': 'application/json' }
      })
    }

    const planConfig = planToWebshareMode(planId)
    const planEnvKey =
      planConfig.type === 'datacenter' ? 'WEBSHARE_DATACENTER_PLAN_ID' : 'WEBSHARE_RESIDENTIAL_PLAN_ID'
    const websharePlanId = Deno.env.get(planEnvKey) ?? undefined

    const { data: assignedRows } = await supabase
      .from('purchased_proxies')
      .select('webshare_proxy_id')
      .eq('status', 'active')
      .not('webshare_proxy_id', 'is', null)

    const assignedIds = new Set((assignedRows ?? []).map((r) => r.webshare_proxy_id as string))

    const pool = await fetchWebshareProxies(webshareKey, {
      mode: planConfig.mode,
      country: planConfig.country,
      planId: websharePlanId
    })

    let available = webshareProxyId
      ? pool.find((p) => p.id === webshareProxyId && !assignedIds.has(p.id))
      : pool.find((p) => !assignedIds.has(p.id))

    if (webshareProxyId && !available) {
      const taken = assignedIds.has(webshareProxyId)
      return new Response(
        JSON.stringify({
          error: taken ? 'PROXY_ALREADY_SOLD' : 'PROXY_NOT_FOUND',
          message: taken
            ? 'This proxy was just purchased by someone else. Pick another from the shop.'
            : 'Proxy not found in your Webshare pool.'
        }),
        { status: 409, headers: { ...cors, 'Content-Type': 'application/json' } }
      )
    }

    if (!available) {
      return new Response(
        JSON.stringify({
          error: 'POOL_EXHAUSTED',
          message: 'No proxies available. Buy more IPs on your Webshare dashboard.'
        }),
        { status: 409, headers: { ...cors, 'Content-Type': 'application/json' } }
      )
    }

    const proxyRecord = {
      id: crypto.randomUUID(),
      user_id: targetUserId,
      plan_id: planId,
      webshare_proxy_id: available.id,
      label: `${planConfig.label} · ${available.city_name ? `${available.city_name}, ` : ''}${available.country_code}`,
      server: available.proxy_address,
      port: String(available.port),
      username: available.username,
      password: available.password,
      country: available.country_code,
      type: planConfig.type,
      status: 'active',
      retail_price: retailPrice(planId),
      expires_at: new Date(Date.now() + accessDaysForPlan(planId) * 24 * 60 * 60 * 1000).toISOString(),
      created_at: new Date().toISOString()
    }

    const { data, error } = await supabase.from('purchased_proxies').insert(proxyRecord).select().single()

    if (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { ...cors, 'Content-Type': 'application/json' }
      })
    }

    return new Response(JSON.stringify(data), {
      headers: { ...cors, 'Content-Type': 'application/json' }
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...cors, 'Content-Type': 'application/json' }
    })
  }
})
