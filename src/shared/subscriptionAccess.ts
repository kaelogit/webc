/** Subscription access rules — keep in sync with supabase/functions/_shared/subscriptionAccess.ts */

export interface SubscriptionLike {
  plan: 'free' | 'premium'
  status: 'active' | 'trialing' | 'cancelled' | 'past_due'
  paystack_subscription_code?: string | null
  trial_ends_at?: string | null
  current_period_end?: string | null
  premium_trial_used?: boolean
}

function isPast(iso: string | null | undefined): boolean {
  if (!iso) return false
  return new Date(iso).getTime() <= Date.now()
}

/** Paystack billing — no end date check; renewal handled by webhooks. */
export function isPaystackBilled(sub: SubscriptionLike): boolean {
  return Boolean(sub.paystack_subscription_code?.trim())
}

/** Manual / comp Premium with a fixed end date (no Paystack subscription). */
export function isGrantedPremium(sub: SubscriptionLike): boolean {
  return sub.plan === 'premium' && sub.status === 'active' && !isPaystackBilled(sub)
}

export function isGrantedPremiumExpired(sub: SubscriptionLike): boolean {
  if (!isGrantedPremium(sub)) return false
  return isPast(sub.current_period_end)
}

export function isTrialExpired(sub: SubscriptionLike): boolean {
  return sub.status === 'trialing' && isPast(sub.trial_ends_at)
}

export function shouldExpireSubscription(sub: SubscriptionLike): boolean {
  return isTrialExpired(sub) || isGrantedPremiumExpired(sub)
}

/** Paid Premium (Paystack or active comp grant within period). */
export function isPaidPremium(sub: SubscriptionLike | null): boolean {
  if (!sub || sub.plan !== 'premium' || sub.status !== 'active') return false
  if (isPaystackBilled(sub)) return true
  if (!sub.current_period_end) return true
  return !isPast(sub.current_period_end)
}

export function isOnPremiumTrial(sub: SubscriptionLike | null): boolean {
  if (!sub || sub.status !== 'trialing' || !sub.trial_ends_at) return false
  return !isPast(sub.trial_ends_at)
}

export function hasPremiumAccess(sub: SubscriptionLike | null): boolean {
  return isPaidPremium(sub) || isOnPremiumTrial(sub)
}

export function trialDaysLeft(sub: SubscriptionLike | null): number | null {
  if (!isOnPremiumTrial(sub) || !sub?.trial_ends_at) return null
  const diff = new Date(sub.trial_ends_at).getTime() - Date.now()
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)))
}

export function canStartPremiumTrial(sub: SubscriptionLike | null): boolean {
  if (!sub) return false
  if (isPaidPremium(sub) || isOnPremiumTrial(sub)) return false
  return !sub.premium_trial_used
}

export function grantedPremiumDaysLeft(sub: SubscriptionLike | null): number | null {
  if (!isGrantedPremium(sub) || !sub?.current_period_end || isPast(sub.current_period_end)) return null
  const diff = new Date(sub.current_period_end).getTime() - Date.now()
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)))
}
