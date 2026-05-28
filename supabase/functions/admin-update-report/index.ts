import { createClient } from '@supabase/supabase-js'
import { requireAdmin } from '../_shared/admin.ts'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })

  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405, headers: cors })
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
    const { reportId, status, adminNote } = await req.json()
    if (!reportId || !status) {
      return new Response(JSON.stringify({ error: 'reportId and status required' }), {
        status: 400,
        headers: { ...cors, 'Content-Type': 'application/json' }
      })
    }

    const { data, error } = await supabase
      .from('proxy_reports')
      .update({
        status,
        admin_note: adminNote?.trim() ?? null
      })
      .eq('id', reportId)
      .select()
      .single()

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
