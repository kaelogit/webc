import { createClient } from '@supabase/supabase-js'
import { fetchWebshareProxies, planToWebshareMode } from '../_shared/webshare.ts'
import { scoreProxyLatency, testProxyConnection } from '../_shared/proxyTest.ts'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })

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

  const authHeader = req.headers.get('Authorization')
  if (!authHeader) {
    return new Response(JSON.stringify({ error: 'Sign in to test proxies' }), {
      status: 401,
      headers: { ...cors, 'Content-Type': 'application/json' }
    })
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  )

  const token = authHeader.replace('Bearer ', '')
  const { data: userData, error: authError } = await supabase.auth.getUser(token)
  if (authError || !userData.user) {
    return new Response(JSON.stringify({ error: 'Invalid session' }), {
      status: 401,
      headers: { ...cors, 'Content-Type': 'application/json' }
    })
  }

  try {
    const body = await req.json()
    const webshareProxyId = body.webshareProxyId as string | undefined
    const planId = body.planId as string | undefined

    if (!webshareProxyId || !planId) {
      return new Response(JSON.stringify({ error: 'webshareProxyId and planId required' }), {
        status: 400,
        headers: { ...cors, 'Content-Type': 'application/json' }
      })
    }

    const planConfig = planToWebshareMode(planId)
    const planEnvKey =
      planConfig.type === 'datacenter' ? 'WEBSHARE_DATACENTER_PLAN_ID' : 'WEBSHARE_RESIDENTIAL_PLAN_ID'
    const websharePlanId = Deno.env.get(planEnvKey) ?? undefined

    const pool = await fetchWebshareProxies(webshareKey, {
      mode: planConfig.mode,
      planId: websharePlanId
    })

    const proxy = pool.find((p) => p.id === webshareProxyId)
    if (!proxy) {
      return new Response(JSON.stringify({ error: 'Proxy not found or no longer available' }), {
        status: 404,
        headers: { ...cors, 'Content-Type': 'application/json' }
      })
    }

    const { ok, latencyMs } = await testProxyConnection(
      proxy.proxy_address,
      proxy.port,
      proxy.username,
      proxy.password
    )

    const scored = scoreProxyLatency(ok, latencyMs)

    return new Response(
      JSON.stringify({
        ok,
        latencyMs,
        signal: scored.signal,
        label: scored.label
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
