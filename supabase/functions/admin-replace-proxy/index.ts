import { createClient } from '@supabase/supabase-js'
import { requireAdmin } from '../_shared/admin.ts'
import {
  fetchWebshareProxies,
  planToWebshareMode,
  replaceProxyByAddress,
  pollReplacementJob
} from '../_shared/webshare.ts'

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
    return new Response(JSON.stringify({ error: 'WEBSHARE_API_KEY not configured' }), {
      status: 503,
      headers: { ...cors, 'Content-Type': 'application/json' }
    })
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  )

  const adminCheck = await requireAdmin(req, supabase)
  if (adminCheck instanceof Response) {
    return new Response(adminCheck.body, {
      status: adminCheck.status,
      headers: { ...cors, 'Content-Type': 'application/json' }
    })
  }

  try {
    const { reportId, adminNote } = await req.json()
    if (!reportId) {
      return new Response(JSON.stringify({ error: 'reportId required' }), {
        status: 400,
        headers: { ...cors, 'Content-Type': 'application/json' }
      })
    }

    const { data: report, error: reportErr } = await supabase
      .from('proxy_reports')
      .select('*')
      .eq('id', reportId)
      .single()

    if (reportErr || !report) {
      return new Response(JSON.stringify({ error: 'Report not found' }), {
        status: 404,
        headers: { ...cors, 'Content-Type': 'application/json' }
      })
    }

    const { data: proxy, error: proxyErr } = await supabase
      .from('purchased_proxies')
      .select('*')
      .eq('id', report.purchased_proxy_id)
      .single()

    if (proxyErr || !proxy) {
      return new Response(JSON.stringify({ error: 'Purchased proxy not found' }), {
        status: 404,
        headers: { ...cors, 'Content-Type': 'application/json' }
      })
    }

    await supabase.from('proxy_reports').update({ status: 'replacing' }).eq('id', reportId)

    const planConfig = planToWebshareMode(proxy.plan_id as string)
    const planEnvKey =
      planConfig.type === 'datacenter' ? 'WEBSHARE_DATACENTER_PLAN_ID' : 'WEBSHARE_RESIDENTIAL_PLAN_ID'
    const websharePlanId = Deno.env.get(planEnvKey) ?? undefined

    const beforePool = await fetchWebshareProxies(webshareKey, {
      mode: planConfig.mode,
      planId: websharePlanId
    })
    const beforeIds = new Set(beforePool.map((p) => p.id))

    const job = await replaceProxyByAddress(
      webshareKey,
      proxy.server as string,
      (proxy.country as string) || planConfig.country,
      websharePlanId
    )

    const completed = await pollReplacementJob(webshareKey, job.id, websharePlanId)
    if (completed.state === 'failed') {
      await supabase.from('proxy_reports').update({ status: 'open' }).eq('id', reportId)
      return new Response(JSON.stringify({ error: completed.error ?? 'Replacement failed' }), {
        status: 500,
        headers: { ...cors, 'Content-Type': 'application/json' }
      })
    }

    const afterPool = await fetchWebshareProxies(webshareKey, {
      mode: planConfig.mode,
      planId: websharePlanId
    })

    const newProxy =
      afterPool.find((p) => !beforeIds.has(p.id)) ??
      afterPool.find((p) => p.proxy_address !== proxy.server)

    if (!newProxy) {
      await supabase.from('proxy_reports').update({ status: 'open' }).eq('id', reportId)
      return new Response(JSON.stringify({ error: 'Could not find new proxy after replacement' }), {
        status: 500,
        headers: { ...cors, 'Content-Type': 'application/json' }
      })
    }

    const newLabel = `${planConfig.label} · ${newProxy.city_name ? `${newProxy.city_name}, ` : ''}${newProxy.country_code}`

    await supabase
      .from('purchased_proxies')
      .update({
        webshare_proxy_id: newProxy.id,
        label: newLabel,
        server: newProxy.proxy_address,
        port: String(newProxy.port),
        username: newProxy.username,
        password: newProxy.password,
        country: newProxy.country_code
      })
      .eq('id', proxy.id)

    await supabase
      .from('proxy_reports')
      .update({
        status: 'resolved',
        admin_note: adminNote?.trim() || 'Replaced via Webshare',
        replaced_at: new Date().toISOString(),
        webshare_proxy_id: newProxy.id
      })
      .eq('id', reportId)

    const { data: updatedProxy } = await supabase
      .from('purchased_proxies')
      .select('*')
      .eq('id', proxy.id)
      .single()

    return new Response(
      JSON.stringify({
        ok: true,
        message: 'Proxy replaced. Customer can Sync purchases to get new credentials.',
        proxy: updatedProxy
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
