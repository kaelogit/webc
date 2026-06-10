/** User-facing plan labels and trial countdown copy */

export function formatTrialDaysLeft(days: number): string {
  if (days <= 0) return 'Trial ended'
  if (days === 1) return '1 day left'
  return `${days} days left`
}

export function isActiveTrial(trialDaysRemaining: number | null | undefined): boolean {
  return trialDaysRemaining != null && trialDaysRemaining > 0
}

export type PlanDisplayKind = 'admin' | 'paid' | 'trial' | 'free'

export function getPlanDisplayKind(
  opts: {
    isAdmin?: boolean
    isPaidPremium?: boolean
    trialDaysRemaining?: number | null
  }
): PlanDisplayKind {
  if (opts.isAdmin) return 'admin'
  if (opts.isPaidPremium) return 'paid'
  if (isActiveTrial(opts.trialDaysRemaining)) return 'trial'
  return 'free'
}

export function getPlanLabel(opts: {
  isAdmin?: boolean
  isPaidPremium?: boolean
  trialDaysRemaining?: number | null
}): string {
  const kind = getPlanDisplayKind(opts)
  if (kind === 'admin') return 'Premium (Admin)'
  if (kind === 'paid') return 'Premium'
  if (kind === 'trial') return `Premium trial · ${formatTrialDaysLeft(opts.trialDaysRemaining!)}`
  return 'Free'
}

/** Short sidebar / badge title */
export function getPlanBadgeTitle(opts: {
  isAdmin?: boolean
  isPaidPremium?: boolean
  trialDaysRemaining?: number | null
}): string {
  const kind = getPlanDisplayKind(opts)
  if (kind === 'admin') return 'Premium'
  if (kind === 'paid') return 'Premium'
  if (kind === 'trial') return 'Premium trial'
  return 'Free plan'
}

export function getTrialPaySoonMessage(trialDaysRemaining: number): string {
  if (trialDaysRemaining <= 1) {
    return 'Trial ends tomorrow — subscribe to keep unlimited apps.'
  }
  if (trialDaysRemaining <= 3) {
    return `Trial ends in ${trialDaysRemaining} days — subscribe soon to keep Premium.`
  }
  return `Full Premium access during your trial · ${formatTrialDaysLeft(trialDaysRemaining)}`
}

export function trialUrgencyTone(days: number): 'calm' | 'soon' | 'urgent' {
  if (days <= 1) return 'urgent'
  if (days <= 3) return 'soon'
  return 'calm'
}
