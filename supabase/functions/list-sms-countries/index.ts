import { createClient } from '@supabase/supabase-js'
import { corsHeaders } from '../_shared/paystack.ts'
import {
  countryDisplayName,
  getServiceCountryOffers,
  serviceDisplayName
} from '../_shared/fivesim.ts'
import { wholesaleUsdToCredits } from '../_shared/smsCredits.ts'
import { expireStaleSmsActivations } from '../_shared/smsActivation.ts'

const PRIORITY = ['usa', 'england', 'canada', 'germany', 'france', 'india', 'indonesia', 'nigeria', 'philippines', 'brazil']

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const { service } = req.method === 'POST' ? await req.json() : { service: null }
    if (!service) {
      return new Response(JSON.stringify({ error: 'service required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    if (!Deno.env.get('FIVESIM_API_KEY')) {
      return new Response(JSON.stringify({ error: 'FIVESIM_API_KEY not configured on server' }), {
        status: 503,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )
    await expireStaleSmsActivations(supabase)

    const offers = await getServiceCountryOffers(String(service))
    const countries = offers
      .map((o) => ({
        country: o.country,
        countryName: countryDisplayName(o.country),
        stock: o.count,
        credits: wholesaleUsdToCredits(o.costUsd),
        priceUsd: o.costUsd
      }))
      .sort((a, b) => {
        const ai = PRIORITY.indexOf(a.country)
        const bi = PRIORITY.indexOf(b.country)
        if (ai !== -1 || bi !== -1) {
          if (ai === -1) return 1
          if (bi === -1) return -1
          return ai - bi
        }
        return a.countryName.localeCompare(b.countryName)
      })

    return new Response(
      JSON.stringify({
        service: String(service),
        serviceName: serviceDisplayName(String(service)),
        countries
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})
