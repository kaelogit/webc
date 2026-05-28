import { createClient } from '@supabase/supabase-js'
import { corsHeaders } from '../_shared/paystack.ts'
import {
  buyActivation,
  countryDisplayName,
  getCountryProductPrice,
  serviceDisplayName
} from '../_shared/fivesim.ts'
import { activationTimestamps, wholesaleUsdToCredits } from '../_shared/smsCredits.ts'
import { addCredits, deductCredits, getOrCreateWallet, resolveUserId } from '../_shared/smsWallet.ts'
import { expireStaleSmsActivations } from '../_shared/smsActivation.ts'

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

    if (!Deno.env.get('FIVESIM_API_KEY')) {
      return new Response(JSON.stringify({ error: 'FIVESIM_API_KEY not configured on server' }), {
        status: 503,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    const { service, country } = await req.json()
    if (!service || !country) {
      return new Response(JSON.stringify({ error: 'service and country required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    await expireStaleSmsActivations(supabase)

    const pricing = await getCountryProductPrice(String(country), String(service))
    if (!pricing || pricing.count <= 0) {
      return new Response(JSON.stringify({ error: 'No numbers available for this service and country' }), {
        status: 409,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    const creditsRequired = wholesaleUsdToCredits(pricing.costUsd)
    const balance = await getOrCreateWallet(supabase, userId)
    if (balance < creditsRequired) {
      return new Response(
        JSON.stringify({ error: 'INSUFFICIENT_CREDITS', creditsRequired, balance }),
        { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const activationId = crypto.randomUUID()
    const timestamps = activationTimestamps()

    await deductCredits(supabase, userId, creditsRequired, 'activate', activationId)

    let order
    try {
      order = await buyActivation(String(country), String(service))
    } catch (err) {
      await addCredits(supabase, userId, creditsRequired, 'refund_provider_fail', activationId)
      throw err
    }

    const { data: activation, error } = await supabase
      .from('sms_activations')
      .insert({
        id: activationId,
        user_id: userId,
        service: String(service),
        service_name: serviceDisplayName(String(service)),
        country: String(country),
        country_name: countryDisplayName(String(country)),
        phone: order.phone,
        fivesim_order_id: order.id,
        credits_charged: creditsRequired,
        wholesale_usd: pricing.costUsd,
        status: 'pending',
        cancel_available_at: timestamps.cancel_available_at,
        expires_at: timestamps.expires_at
      })
      .select('*')
      .single()

    if (error) throw error

    const newBalance = await getOrCreateWallet(supabase, userId)

    return new Response(JSON.stringify({ activation, balance: newBalance }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  } catch (err) {
    const message = String(err)
    return new Response(JSON.stringify({ error: message }), {
      status: message.includes('INSUFFICIENT') ? 402 : 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})
