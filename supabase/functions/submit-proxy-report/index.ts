import { createClient } from '@supabase/supabase-js'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
}

const REPLACEMENT_WINDOW_HOURS = 4

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })

  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405, headers: cors })
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  )

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Not authenticated' }), {
        status: 401,
        headers: { ...cors, 'Content-Type': 'application/json' }
      })
    }

    const token = authHeader.replace('Bearer ', '')
    const { data: userData } = await supabase.auth.getUser(token)
    const user = userData.user
    if (!user) {
      return new Response(JSON.stringify({ error: 'Not authenticated' }), {
        status: 401,
        headers: { ...cors, 'Content-Type': 'application/json' }
      })
    }

    const { purchasedProxyId, issue } = await req.json()
    if (!purchasedProxyId) {
      return new Response(JSON.stringify({ error: 'purchasedProxyId required' }), {
        status: 400,
        headers: { ...cors, 'Content-Type': 'application/json' }
      })
    }

    const { data: proxy, error: proxyErr } = await supabase
      .from('purchased_proxies')
      .select('*')
      .eq('id', purchasedProxyId)
      .eq('user_id', user.id)
      .eq('status', 'active')
      .single()

    if (proxyErr || !proxy) {
      return new Response(JSON.stringify({ error: 'Proxy not found' }), {
        status: 404,
        headers: { ...cors, 'Content-Type': 'application/json' }
      })
    }

    const purchasedAt = new Date(proxy.created_at as string).getTime()
    const windowMs = REPLACEMENT_WINDOW_HOURS * 60 * 60 * 1000
    if (Date.now() - purchasedAt > windowMs) {
      return new Response(
        JSON.stringify({
          error: 'REPORT_WINDOW_EXPIRED',
          message: `Reports must be submitted within ${REPLACEMENT_WINDOW_HOURS} hours of purchase.`
        }),
        { status: 400, headers: { ...cors, 'Content-Type': 'application/json' } }
      )
    }

    const { data: existing } = await supabase
      .from('proxy_reports')
      .select('id')
      .eq('purchased_proxy_id', purchasedProxyId)
      .eq('status', 'open')
      .maybeSingle()

    if (existing) {
      return new Response(JSON.stringify({ error: 'You already have an open report for this proxy.' }), {
        status: 409,
        headers: { ...cors, 'Content-Type': 'application/json' }
      })
    }

    const { data: report, error } = await supabase
      .from('proxy_reports')
      .insert({
        user_id: user.id,
        user_email: user.email,
        purchased_proxy_id: purchasedProxyId,
        webshare_proxy_id: proxy.webshare_proxy_id,
        proxy_label: proxy.label,
        issue: issue?.trim() || 'Proxy not working',
        status: 'open'
      })
      .select()
      .single()

    if (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { ...cors, 'Content-Type': 'application/json' }
      })
    }

    return new Response(JSON.stringify(report), {
      headers: { ...cors, 'Content-Type': 'application/json' }
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...cors, 'Content-Type': 'application/json' }
    })
  }
})
