/** Subscription access rules — keep in sync with src/shared/subscriptionAccess.ts */

export interface SubscriptionLike {
  plan: string
  status: string
  paystack_subscription_code?: string | null
  trial_ends_at?: string | null
  current_period_end?: string | null
}

function isPast(iso: string | null | undefined): boolean {
  if (!iso) return false
  return new Date(iso).getTime() <= Date.now()
}

export function isPaystackBilled(sub: SubscriptionLike): boolean {
  return Boolean(sub.paystack_subscription_code?.trim())
}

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
