import { createClient, SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false
      }
    })
  : null

export interface SubscriptionRow {
  id: string
  user_id: string
  paystack_customer_code: string | null
  paystack_subscription_code: string | null
  plan: 'free' | 'premium'
  status: 'active' | 'trialing' | 'cancelled' | 'past_due'
  trial_ends_at: string | null
  premium_trial_used: boolean
  current_period_end: string | null
  created_at: string
}

/** Paid Premium via Paystack (or legacy active premium without trial flag). */
export function isPaidPremium(sub: SubscriptionRow | null): boolean {
  if (!sub) return false
  return sub.plan === 'premium' && sub.status === 'active'
}

/** Optional 7-day trial — unlimited apps, but not "Premium" until paid. */
export function isOnPremiumTrial(sub: SubscriptionRow | null): boolean {
  if (!sub || sub.status !== 'trialing' || !sub.trial_ends_at) return false
  return new Date(sub.trial_ends_at) > new Date()
}

/** Unlimited apps: paid Premium, active trial, or admin (handled in store). */
export function hasPremiumAccess(sub: SubscriptionRow | null): boolean {
  return isPaidPremium(sub) || isOnPremiumTrial(sub)
}

/** @deprecated use hasPremiumAccess */
export function computeIsPremium(sub: SubscriptionRow | null): boolean {
  return hasPremiumAccess(sub)
}

export function trialDaysLeft(sub: SubscriptionRow | null): number | null {
  if (!isOnPremiumTrial(sub) || !sub?.trial_ends_at) return null
  const diff = new Date(sub.trial_ends_at).getTime() - Date.now()
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)))
}

export function canStartPremiumTrial(sub: SubscriptionRow | null): boolean {
  if (!sub) return false
  if (isPaidPremium(sub) || isOnPremiumTrial(sub)) return false
  return !sub.premium_trial_used
}
