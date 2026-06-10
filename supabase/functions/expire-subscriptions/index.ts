import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { shouldExpireSubscription } from '../_shared/subscriptionAccess.ts'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
}

async function expireUserIfNeeded(
  supabaseAdmin: ReturnType<typeof createClient>,
  userId: string
): Promise<boolean> {
  const { data: sub, error } = await supabaseAdmin
    .from('subscriptions')
    .select('plan, status, paystack_subscription_code, trial_ends_at, current_period_end')
    .eq('user_id', userId)
    .maybeSingle()

  if (error || !sub || !shouldExpireSubscription(sub)) return false

  const { error: updateError } = await supabaseAdmin
    .from('subscriptions')
    .update({
      plan: 'free',
      status: 'active',
      trial_ends_at: null,
      current_period_end: null,
      updated_at: new Date().toISOString()
    })
    .eq('user_id', userId)

  if (updateError) throw updateError
  return true
}

async function expireAllStale(supabaseAdmin: ReturnType<typeof createClient>): Promise<number> {
  const { data, error } = await supabaseAdmin.rpc('expire_stale_subscriptions')
  if (error) throw error
  return typeof data === 'number' ? data : 0
}

/** Downgrade expired trials and comp Premium grants (not Paystack-billed). */
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })

  const supabaseAdmin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  )

  try {
    const authHeader = req.headers.get('Authorization')
    let expired = 0

    if (authHeader) {
      const supabaseUser = createClient(
        Deno.env.get('SUPABASE_URL')!,
        Deno.env.get('SUPABASE_ANON_KEY')!,
        { global: { headers: { Authorization: authHeader } } }
      )
      const { data: authData, error: authError } = await supabaseUser.auth.getUser()
      if (authError || !authData.user) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), {
          status: 401,
          headers: { ...cors, 'Content-Type': 'application/json' }
        })
      }
      if (await expireUserIfNeeded(supabaseAdmin, authData.user.id)) expired = 1
    } else {
      expired = await expireAllStale(supabaseAdmin)
    }

    return new Response(JSON.stringify({ ok: true, expired }), {
      headers: { ...cors, 'Content-Type': 'application/json' }
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...cors, 'Content-Type': 'application/json' }
    })
  }
})