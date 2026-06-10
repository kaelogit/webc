import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import { useSubscriptionStore } from '../../store/subscriptionStore'
import { getClientAdminEmails, isAdminEmail } from '@shared/admin'
import {
  formatTrialDaysLeft,
  getPlanLabel,
  getTrialPaySoonMessage,
  isActiveTrial,
  trialUrgencyTone
} from '@shared/planDisplay'
import { formatPrice, PREMIUM_MONTHLY_PRICE } from '@shared/pricing'

export default function ProfilePage() {
  const navigate = useNavigate()
  const { user, isConfigured, signOut } = useAuthStore()
  const {
    subscription,
    isPaidPremium,
    trialDaysRemaining,
    fetchSubscription
  } = useSubscriptionStore()

  const isAdmin = isAdminEmail(user?.email, getClientAdminEmails())
  const displayName =
    (user?.user_metadata?.full_name as string | undefined)?.trim() ||
    user?.email?.split('@')[0] ||
    'User'

  useEffect(() => {
    if (user) fetchSubscription()
  }, [user, fetchSubscription])

  const onTrial = isActiveTrial(trialDaysRemaining)
  const planLabel = getPlanLabel({ isAdmin, isPaidPremium, trialDaysRemaining })
  const trialEndsAt = subscription?.trial_ends_at
    ? new Date(subscription.trial_ends_at).toLocaleDateString(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric'
      })
    : null

  const handleSignOut = async () => {
    await signOut()
    navigate('/login')
  }

  return (
    <div className="flex-1 bg-surface overflow-auto">
      <div className="page-header">
        <h1 className="page-title">Profile</h1>
        <p className="page-subtitle">Your account and plan</p>
      </div>

      <div className="p-8 max-w-lg space-y-6">
        {!isConfigured ? (
          <section className="glass-panel p-5">
            <p className="text-sm text-muted">Running in local-only mode. Sign in is not configured.</p>
          </section>
        ) : !user ? (
          <section className="glass-panel p-5">
            <p className="text-sm text-muted mb-4">You are not signed in.</p>
            <Link to="/login" className="btn-primary text-sm py-2 px-4 inline-block">
              Sign in
            </Link>
          </section>
        ) : (
          <>
            <section className="glass-panel p-6 flex items-center gap-4">
              <div className="w-14 h-14 bg-gradient-to-br from-accent to-accent-muted rounded-2xl flex items-center justify-center text-white text-xl font-bold shrink-0">
                {displayName[0]?.toUpperCase()}
              </div>
              <div className="min-w-0">
                <h2 className="text-white text-lg font-semibold truncate">{displayName}</h2>
                <p className="text-muted text-sm truncate">{user.email}</p>
              </div>
            </section>

            <section className="glass-panel p-5 space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-muted">Plan</span>
                <span className="text-white text-right font-medium">{planLabel}</span>
              </div>
              {onTrial && trialDaysRemaining != null && (
                <>
                  <div className="flex justify-between gap-4">
                    <span className="text-muted">Trial countdown</span>
                    <span
                      className={
                        trialUrgencyTone(trialDaysRemaining) === 'urgent'
                          ? 'text-amber-400 font-semibold'
                          : 'text-accent-hover font-medium'
                      }
                    >
                      {formatTrialDaysLeft(trialDaysRemaining)}
                    </span>
                  </div>
                  {trialEndsAt && (
                    <div className="flex justify-between gap-4">
                      <span className="text-muted">Trial ends</span>
                      <span className="text-white">{trialEndsAt}</span>
                    </div>
                  )}
                  <p className="text-xs text-muted leading-relaxed pt-1 border-t border-border">
                    {getTrialPaySoonMessage(trialDaysRemaining)} After that, you return to the free plan (
                    {formatPrice(PREMIUM_MONTHLY_PRICE)}/mo for unlimited apps).
                  </p>
                </>
              )}
              {subscription?.status && !onTrial && (
                <div className="flex justify-between gap-4">
                  <span className="text-muted">Status</span>
                  <span className="text-white capitalize">{subscription.status}</span>
                </div>
              )}
              {user.created_at && (
                <div className="flex justify-between gap-4">
                  <span className="text-muted">Member since</span>
                  <span className="text-white">
                    {new Date(user.created_at).toLocaleDateString()}
                  </span>
                </div>
              )}
              {!isPaidPremium && !isAdmin && (
                <Link
                  to="/upgrade"
                  className="block text-center text-xs text-accent-hover hover:text-white mt-2 pt-3 border-t border-border"
                >
                  {onTrial ? 'Subscribe to keep Premium →' : 'Upgrade to Premium →'}
                </Link>
              )}
            </section>

            <button
              type="button"
              onClick={handleSignOut}
              className="w-full py-3 rounded-xl border border-red-500/30 text-red-400 hover:bg-red-500/10 text-sm font-medium transition"
            >
              Sign out
            </button>
          </>
        )}
      </div>
    </div>
  )
}
