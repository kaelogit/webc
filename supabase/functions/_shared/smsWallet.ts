import type { SupabaseClient } from '@supabase/supabase-js'

export async function getOrCreateWallet(supabase: SupabaseClient, userId: string): Promise<number> {
  const { data } = await supabase.from('sms_wallets').select('credit_balance').eq('user_id', userId).maybeSingle()
  if (data) return data.credit_balance as number

  await supabase.from('sms_wallets').insert({ user_id: userId, credit_balance: 0 })
  return 0
}

export async function addCredits(
  supabase: SupabaseClient,
  userId: string,
  credits: number,
  reason: string,
  referenceId?: string
): Promise<number> {
  await getOrCreateWallet(supabase, userId)
  const { data } = await supabase.from('sms_wallets').select('credit_balance').eq('user_id', userId).single()
  const next = (data?.credit_balance ?? 0) + credits
  await supabase.from('sms_wallets').update({ credit_balance: next, updated_at: new Date().toISOString() }).eq('user_id', userId)
  await supabase.from('sms_credit_ledger').insert({
    user_id: userId,
    delta: credits,
    reason,
    reference_id: referenceId ?? null
  })
  return next
}

export async function deductCredits(
  supabase: SupabaseClient,
  userId: string,
  credits: number,
  reason: string,
  referenceId?: string
): Promise<number> {
  const balance = await getOrCreateWallet(supabase, userId)
  if (balance < credits) throw new Error('INSUFFICIENT_CREDITS')
  const next = balance - credits
  await supabase.from('sms_wallets').update({ credit_balance: next, updated_at: new Date().toISOString() }).eq('user_id', userId)
  await supabase.from('sms_credit_ledger').insert({
    user_id: userId,
    delta: -credits,
    reason,
    reference_id: referenceId ?? null
  })
  return next
}

export async function resolveUserId(
  supabase: SupabaseClient,
  req: Request
): Promise<string | null> {
  const authHeader = req.headers.get('Authorization')
  if (!authHeader) return null
  const token = authHeader.replace('Bearer ', '')
  const { data } = await supabase.auth.getUser(token)
  return data.user?.id ?? null
}
