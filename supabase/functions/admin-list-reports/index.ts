import { createClient } from '@supabase/supabase-js'
import { requireAdmin } from '../_shared/admin.ts'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })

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
    let status = 'open'
    if (req.method === 'POST') {
      const body = await req.json().catch(() => ({}))
      status = body.status ?? 'open'
    } else {
      status = new URL(req.url).searchParams.get('status') ?? 'open'
    }

    let query = supabase
      .from('proxy_reports')
      .select('*, purchased_proxies(server, port, username, password, country, type, plan_id, created_at)')
      .order('created_at', { ascending: false })
      .limit(100)

    if (status !== 'all') {
      query = query.eq('status', status)
    }

    const { data, error } = await query

    if (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { ...cors, 'Content-Type': 'application/json' }
      })
    }

    return new Response(JSON.stringify({ reports: data ?? [] }), {
      headers: { ...cors, 'Content-Type': 'application/json' }
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...cors, 'Content-Type': 'application/json' }
    })
  }
})
