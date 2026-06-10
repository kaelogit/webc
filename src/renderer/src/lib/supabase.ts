import { createClient, SupabaseClient } from '@supabase/supabase-js'
import {
  canStartPremiumTrial,
  hasPremiumAccess,
  isOnPremiumTrial,
  isPaidPremium,
  trialDaysLeft,
  type SubscriptionLike
} from '@shared/subscriptionAccess'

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

export interface SubscriptionRow extends SubscriptionLike {
  id: string
  user_id: string
  paystack_customer_code: string | null
  paystack_subscription_code: string | null
  premium_trial_used: boolean
  created_at: string
}

export { isPaidPremium, isOnPremiumTrial, hasPremiumAccess, trialDaysLeft, canStartPremiumTrial }

/** @deprecated use hasPremiumAccess */
export function computeIsPremium(sub: SubscriptionRow | null): boolean {
  return hasPremiumAccess(sub)
}
