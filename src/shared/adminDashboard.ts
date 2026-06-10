import {
  grantedPremiumDaysLeft,
  hasPremiumAccess,
  isOnPremiumTrial,
  isPaidPremium,
  isPaystackBilled,
  trialDaysLeft,
  type SubscriptionLike
} from './subscriptionAccess'
import { formatTrialDaysLeft } from './planDisplay'

export interface AdminUserRow {
  user_id: string
  email: string
  created_at: string
  plan: string
  status: string
  trial_ends_at: string | null
  current_period_end: string | null
  paystack_subscription_code: string | null
  premium_trial_used: boolean
  apps_count: number
  open_reports: number
  last_app_opened: string | null
}

export interface AdminDashboardStats {
  total_users: number
  premium_users: number
  free_users: number
  trialing_users: number
  open_reports: number
}

function asSubscription(row: AdminUserRow): SubscriptionLike {
  return {
    plan: row.plan === 'premium' ? 'premium' : 'free',
    status: row.status as SubscriptionLike['status'],
    paystack_subscription_code: row.paystack_subscription_code,
    trial_ends_at: row.trial_ends_at,
    current_period_end: row.current_period_end,
    premium_trial_used: row.premium_trial_used
  }
}

export function describeUserPlan(row: AdminUserRow): string {
  const sub = asSubscription(row)
  if (isPaidPremium(sub)) {
    if (isPaystackBilled(sub)) return 'Premium · Paystack'
    const days = grantedPremiumDaysLeft(sub)
    if (days != null) return `Premium · comp (${days}d left)`
    return 'Premium · comp'
  }
  if (isOnPremiumTrial(sub)) {
    const days = trialDaysLeft(sub)
    return days != null ? `Premium trial · ${formatTrialDaysLeft(days)}` : 'Premium trial'
  }
  return 'Free'
}

export function premiumDaysLeftLabel(row: AdminUserRow): string {
  const sub = asSubscription(row)
  if (isPaidPremium(sub) && !isPaystackBilled(sub)) {
    const days = grantedPremiumDaysLeft(sub)
    if (days != null) return `${days}d`
    return '—'
  }
  if (isOnPremiumTrial(sub)) {
    const days = trialDaysLeft(sub)
    return days != null ? `${days}d` : '—'
  }
  return '—'
}

export function isUserPremium(row: AdminUserRow): boolean {
  return hasPremiumAccess(asSubscription(row))
}

export function usersToCsv(users: AdminUserRow[]): string {
  const header =
    'email,plan_label,plan,status,premium_days_left,apps_count,open_reports,joined,last_app_opened,paystack'
  const lines = users.map((u) => {
    const cols = [
      u.email,
      describeUserPlan(u),
      u.plan,
      u.status,
      premiumDaysLeftLabel(u),
      String(u.apps_count),
      String(u.open_reports),
      u.created_at,
      u.last_app_opened ?? '',
      u.paystack_subscription_code ? 'yes' : 'no'
    ]
    return cols.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')
  })
  return [header, ...lines].join('\n')
}

export function downloadCsv(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
