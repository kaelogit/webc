import type { SupabaseClient } from '@supabase/supabase-js'

/** Mark past-due proxies expired and detach them from user apps — IPs return to shop inventory */
export async function expireStalePurchasedProxies(supabase: SupabaseClient): Promise<number> {
  const now = new Date().toISOString()

  const { data: stale, error } = await supabase
    .from('purchased_proxies')
    .select('id')
    .eq('status', 'active')
    .not('expires_at', 'is', null)
    .lt('expires_at', now)

  if (error || !stale?.length) return 0

  const ids = stale.map((r) => r.id as string)

  await supabase.from('purchased_proxies').update({ status: 'expired' }).in('id', ids)

  await supabase
    .from('installed_apps')
    .update({ proxy_mode: 'none', proxy_purchase_id: null })
    .in('proxy_purchase_id', ids)

  return ids.length
}
