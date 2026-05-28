import { createClient } from '@supabase/supabase-js'
import { corsHeaders } from '../_shared/paystack.ts'
import { expireStaleSmsActivations } from '../_shared/smsActivation.ts'
import { getAllServicesCatalog } from '../_shared/fivesim.ts'
import { getOrCreateWallet } from '../_shared/smsWallet.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  )

  try {
    if (!Deno.env.get('FIVESIM_API_KEY')) {
      return new Response(JSON.stringify({ error: 'FIVESIM_API_KEY not configured on server' }), {
        status: 503,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    await expireStaleSmsActivations(supabase)

    const services = await getAllServicesCatalog()

    let walletBalance: number | null = null
    const authHeader = req.headers.get('Authorization')
    if (authHeader) {
      const token = authHeader.replace('Bearer ', '')
      const { data: userData } = await supabase.auth.getUser(token)
      if (userData.user) {
        walletBalance = await getOrCreateWallet(supabase, userData.user.id)
      }
    }

    return new Response(JSON.stringify({ services, walletBalance, total: services.length }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})
