import { createClient } from '@supabase/supabase-js'
import { corsHeaders } from '../_shared/paystack.ts'
import { expireStaleSmsActivations, refreshPendingActivation } from '../_shared/smsActivation.ts'
import { getOrCreateWallet, resolveUserId } from '../_shared/smsWallet.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  )

  try {
    const userId = await resolveUserId(supabase, req)
    if (!userId) {
      return new Response(JSON.stringify({ error: 'Sign in required' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    await expireStaleSmsActivations(supabase)

    const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {}
    const activationId = body.activationId as string | undefined

    if (activationId) {
      const { data: row } = await supabase
        .from('sms_activations')
        .select('*')
        .eq('id', activationId)
        .eq('user_id', userId)
        .maybeSingle()
      if (!row) {
        return new Response(JSON.stringify({ error: 'Not found' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        })
      }
      const updated = await refreshPendingActivation(supabase, row)
      const balance = await getOrCreateWallet(supabase, userId)
      return new Response(JSON.stringify({ activation: updated, balance }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    const { data: pending } = await supabase
      .from('sms_activations')
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false })

    const activations = []
    for (const row of pending ?? []) {
      activations.push(await refreshPendingActivation(supabase, row))
    }

    const balance = await getOrCreateWallet(supabase, userId)
    return new Response(JSON.stringify({ activations, balance }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})
