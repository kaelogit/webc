import { createClient } from '@supabase/supabase-js'
import { verifyWebhookSignature } from '../_shared/paystack.ts'
import { addCredits } from '../_shared/smsWallet.ts'

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
)

async function provisionProxyForUser(
  userId: string,
  planId: string,
  webshareProxyId?: string
): Promise<void> {
  const fnUrl = `${Deno.env.get('SUPABASE_URL')}/functions/v1/provision-proxy`
  const res = await fetch(fnUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ userId, planId, webshareProxyId })
  })
  if (!res.ok) {
    const err = await res.text()
    console.error('provision-proxy failed:', err)
  }
}

function metaString(meta: Record<string, unknown> | undefined, key: string): string | undefined {
  const value = meta?.[key]
  return value != null ? String(value) : undefined
}

Deno.serve(async (req) => {
  const signature = req.headers.get('x-paystack-signature')
  const body = await req.text()

  const valid = await verifyWebhookSignature(body, signature)
  if (!valid) {
    return new Response('Invalid signature', { status: 400 })
  }

  let payload: { event: string; data: Record<string, unknown> }
  try {
    payload = JSON.parse(body)
  } catch {
    return new Response('Invalid JSON', { status: 400 })
  }

  const event = payload.event
  const data = payload.data ?? {}

  if (event === 'charge.success') {
    const meta = (data.metadata ?? {}) as Record<string, unknown>
    const userId = metaString(meta, 'user_id')
    const purchaseType = metaString(meta, 'purchase_type')
    const planId = metaString(meta, 'plan_id')
    const webshareProxyId = metaString(meta, 'webshare_proxy_id')

    if (purchaseType === 'proxy_addon' && userId && planId) {
      await provisionProxyForUser(userId, planId, webshareProxyId)
    } else if (purchaseType === 'sms_credits' && userId) {
      const credits = parseInt(metaString(meta, 'credits') ?? '0', 10)
      if (credits > 0) {
        await addCredits(supabase, userId, credits, 'pack_purchase')
      }
    } else if (userId && purchaseType === 'premium') {
      const customer = data.customer as Record<string, unknown> | undefined
      const subscription = data.subscription as Record<string, unknown> | undefined
      await supabase.from('subscriptions').upsert(
        {
          user_id: userId,
          paystack_customer_code: customer?.customer_code ? String(customer.customer_code) : null,
          paystack_subscription_code: subscription?.subscription_code
            ? String(subscription.subscription_code)
            : data.subscription_code
              ? String(data.subscription_code)
              : null,
          plan: 'premium',
          status: 'active',
          trial_ends_at: null,
          premium_trial_used: true
        },
        { onConflict: 'user_id' }
      )
    }
  }

  if (event === 'subscription.create') {
    const customer = data.customer as Record<string, unknown> | undefined
    const meta = (data.metadata ?? customer?.metadata ?? {}) as Record<string, unknown>
    const userId = metaString(meta, 'user_id')
    if (userId) {
      await supabase.from('subscriptions').upsert(
        {
          user_id: userId,
          paystack_customer_code: customer?.customer_code ? String(customer.customer_code) : null,
          paystack_subscription_code: data.subscription_code ? String(data.subscription_code) : null,
          plan: 'premium',
          status: 'active',
          trial_ends_at: null,
          premium_trial_used: true
        },
        { onConflict: 'user_id' }
      )
    }
  }

  if (event === 'subscription.disable' || event === 'subscription.not_renew') {
    const subCode = data.subscription_code ? String(data.subscription_code) : null
    if (subCode) {
      await supabase
        .from('subscriptions')
        .update({ plan: 'free', status: 'cancelled' })
        .eq('paystack_subscription_code', subCode)
    }
  }

  if (event === 'invoice.payment_failed') {
    const subCode = data.subscription ? String(data.subscription) : null
    if (subCode) {
      await supabase
        .from('subscriptions')
        .update({ status: 'past_due' })
        .eq('paystack_subscription_code', subCode)
    }
  }

  return new Response(JSON.stringify({ received: true }), {
    headers: { 'Content-Type': 'application/json' }
  })
})
