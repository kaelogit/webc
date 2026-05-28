import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { cancelOrder, checkOrder, extractSmsCode, finishOrder } from './fivesim.ts'
import { addCredits } from './smsWallet.ts'

export async function expireStaleSmsActivations(supabase: SupabaseClient): Promise<void> {
  const now = new Date().toISOString()
  const { data: stale } = await supabase
    .from('sms_activations')
    .select('*')
    .eq('status', 'pending')
    .lt('expires_at', now)

  for (const row of stale ?? []) {
    if (row.fivesim_order_id && !row.sms_code) {
      try {
        await cancelOrder(Number(row.fivesim_order_id))
      } catch {
        /* provider may already have closed the order */
      }
    }
    await supabase
      .from('sms_activations')
      .update({ status: 'expired' })
      .eq('id', row.id)
      .eq('status', 'pending')
  }
}

export async function refreshPendingActivation(
  supabase: SupabaseClient,
  row: Record<string, unknown>
): Promise<Record<string, unknown>> {
  if (row.status !== 'pending' || !row.fivesim_order_id) return row

  const now = Date.now()
  if (new Date(String(row.expires_at)).getTime() < now) {
    await supabase.from('sms_activations').update({ status: 'expired' }).eq('id', row.id)
    return { ...row, status: 'expired' }
  }

  try {
    const order = await checkOrder(Number(row.fivesim_order_id))
    const { code, text } = extractSmsCode(order)
    if (code) {
      const completed_at = new Date().toISOString()
      await supabase
        .from('sms_activations')
        .update({ status: 'completed', sms_code: code, sms_text: text, completed_at })
        .eq('id', row.id)
      try {
        await finishOrder(Number(row.fivesim_order_id))
      } catch {
        /* optional */
      }
      return { ...row, status: 'completed', sms_code: code, sms_text: text, completed_at }
    }
  } catch {
    /* keep pending */
  }

  return row
}

export async function cancelActivationById(
  supabase: SupabaseClient,
  userId: string,
  activationId: string
): Promise<{ ok: boolean; error?: string; balance?: number }> {
  await expireStaleSmsActivations(supabase)

  const { data: row } = await supabase
    .from('sms_activations')
    .select('*')
    .eq('id', activationId)
    .eq('user_id', userId)
    .maybeSingle()

  if (!row) return { ok: false, error: 'Activation not found' }
  if (row.status !== 'pending') return { ok: false, error: 'Activation is not pending' }
  if (row.sms_code) return { ok: false, error: 'SMS already received — cannot cancel' }

  const now = Date.now()
  if (now < new Date(String(row.cancel_available_at)).getTime()) {
    return { ok: false, error: 'Cancel available after 2 minutes' }
  }

  if (row.fivesim_order_id) {
    try {
      await cancelOrder(Number(row.fivesim_order_id))
    } catch (err) {
      return { ok: false, error: String(err) }
    }
  }

  await supabase
    .from('sms_activations')
    .update({ status: 'cancelled', cancelled_at: new Date().toISOString() })
    .eq('id', activationId)

  const balance = await addCredits(
    supabase,
    userId,
    row.credits_charged,
    'refund_cancel',
    activationId
  )

  return { ok: true, balance }
}
