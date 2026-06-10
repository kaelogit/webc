import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { requireAdmin } from '../_shared/admin.ts'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
}

interface UserRow {
  user_id: string
  email: string
  created_at: string
  plan: string
  status: string
  trial_ends_at: string | null
  current_period_end: string | null
  paystack_subscription_code: string | null
  premium_trial_used: boolean
  apps_count: number
  open_reports: number
  last_app_opened: string | null
}

function isPremiumRow(row: UserRow): boolean {
  if (row.plan === 'premium' && row.status === 'active') {
    if (row.paystack_subscription_code?.trim()) return true
    if (!row.current_period_end) return true
    return new Date(row.current_period_end).getTime() > Date.now()
  }
  if (row.status === 'trialing' && row.trial_ends_at) {
    return new Date(row.trial_ends_at).getTime() > Date.now()
  }
  return false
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
    const { data: users, error } = await supabase.rpc('admin_user_overview')
    if (error) throw error

    const rows = (users ?? []) as UserRow[]
    const premiumUsers = rows.filter(isPremiumRow)
    const trialingUsers = rows.filter(
      (r) => r.status === 'trialing' && r.trial_ends_at && new Date(r.trial_ends_at).getTime() > Date.now()
    )

    const { count: openReports } = await supabase
      .from('proxy_reports')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'open')

    return new Response(
      JSON.stringify({
        stats: {
          total_users: rows.length,
          premium_users: premiumUsers.length,
          free_users: rows.length - premiumUsers.length,
          trialing_users: trialingUsers.length,
          open_reports: openReports ?? 0
        },
        users: rows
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
