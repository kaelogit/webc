import { useState } from 'react'
import { useSubscriptionStore } from '../../store/subscriptionStore'
import { useAuthStore } from '../../store/authStore'
import { supabase } from '../../lib/supabase'
import { formatPrice, PREMIUM_MONTHLY_PRICE } from '@shared/pricing'
import { UI_COPY } from '@shared/uiCopy'
import {
  formatTrialDaysLeft,
  getTrialPaySoonMessage,
  isActiveTrial,
  trialUrgencyTone
} from '@shared/planDisplay'

const CHECKOUT_URL = import.meta.env.VITE_PAYSTACK_CHECKOUT_URL as string | undefined

export default function UpgradePage() {
  const {
    isPaidPremium,
    trialDaysRemaining,
    canStartTrial,
    startPremiumTrial,
    fetchSubscription
  } = useSubscriptionStore()
  const { user } = useAuthStore()
  const [loading, setLoading] = useState(false)
  const [trialLoading, setTrialLoading] = useState(false)
  const [error, setError] = useState('')

  const handleUpgrade = async () => {
    setLoading(true)
    setError('')

    try {
      if (CHECKOUT_URL) {
        const url = CHECKOUT_URL.includes('?')
          ? `${CHECKOUT_URL}&client_reference_id=${user?.id}`
          : `${CHECKOUT_URL}?client_reference_id=${user?.id}`
        await window.webcell.shell.openExternal(url)
        return
      }

      if (supabase && user) {
        const { data, error: fnError } = await supabase.functions.invoke('create-checkout', {
          body: { userId: user.id, email: user.email }
        })
        if (fnError) throw fnError
        if (data?.url) {
          await window.webcell.shell.openExternal(data.url)
          return
        }
      }

      setError('Checkout is not available right now. Please try again later.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed')
    } finally {
      setLoading(false)
    }
  }

  const handleStartTrial = async () => {
    setTrialLoading(true)
    setError('')
    const result = await startPremiumTrial()
    if (result.error) setError(result.error)
    setTrialLoading(false)
  }

  const handleRefresh = async () => {
    await fetchSubscription()
  }

  const onTrial = isActiveTrial(trialDaysRemaining)
  const trialUrgency = onTrial && trialDaysRemaining != null ? trialUrgencyTone(trialDaysRemaining) : 'calm'

  if (isPaidPremium) {
    return (
      <div className="flex-1 bg-surface flex items-center justify-center p-8">
        <div className="text-center">
          <div className="text-4xl mb-4">✦</div>
          <h1 className="text-white text-2xl font-bold">You&apos;re on Premium</h1>
          <p className="text-gray-400 text-sm mt-2">Unlimited apps + cloud sync active.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 bg-surface overflow-auto flex items-center justify-center p-8">
      <div className="max-w-md w-full bg-surface-card border border-border rounded-2xl p-8 text-center">
        {onTrial && trialDaysRemaining != null && (
          <div
            className={`mb-6 rounded-xl px-4 py-3 text-left border ${
              trialUrgency === 'urgent'
                ? 'bg-amber-500/10 border-amber-500/30'
                : 'bg-accent/10 border-accent/30'
            }`}
          >
            <p className="text-white text-sm font-semibold">Premium trial active</p>
            <p
              className={`text-lg font-bold mt-1 ${
                trialUrgency === 'urgent' ? 'text-amber-300' : 'text-accent-hover'
              }`}
            >
              {formatTrialDaysLeft(trialDaysRemaining)}
            </p>
            <p className="text-xs text-muted mt-2 leading-relaxed">{getTrialPaySoonMessage(trialDaysRemaining)}</p>
          </div>
        )}

        <div className="text-3xl mb-4">✦</div>
        <h1 className="text-white text-2xl font-bold">
          {onTrial ? 'Keep Premium after your trial' : 'WebCell Premium'}
        </h1>
        <p className="text-muted text-sm mt-2">
          {onTrial
            ? 'Subscribe now so unlimited apps and sync continue when the trial ends.'
            : 'Free plan includes 5 apps. Premium is unlimited.'}
        </p>
        <p className="text-4xl font-bold text-white mt-4">
          {formatPrice(PREMIUM_MONTHLY_PRICE)}
          <span className="text-lg text-muted font-normal">/month</span>
        </p>

        <ul className="text-left text-sm text-muted mt-8 space-y-3">
          <li>✓ Unlimited installed apps</li>
          <li>✓ Cloud sync across devices</li>
          <li>✓ Unique browser profile per app</li>
          <li>✓ BYOP proxy per app</li>
        </ul>

        {error && (
          <div className="mt-4 bg-red-500/10 border border-red-500/30 text-red-400 rounded-lg p-3 text-xs text-left">
            {error}
          </div>
        )}

        {canStartTrial && (
          <button
            onClick={handleStartTrial}
            disabled={trialLoading}
            className="w-full mt-6 py-3 rounded-xl border border-accent/40 text-accent-hover font-semibold transition hover:bg-accent/10 disabled:opacity-50"
          >
            {trialLoading ? 'Starting trial…' : 'Start 7-day Premium trial (free)'}
          </button>
        )}

        {UI_COPY.showExternalPremiumCheckout ? (
          <>
            <button
              onClick={handleUpgrade}
              disabled={loading}
              className="w-full mt-3 py-3 rounded-xl bg-accent hover:bg-accent-hover text-white font-semibold transition disabled:opacity-50"
            >
              {loading
                ? 'Opening checkout…'
                : onTrial
                  ? `Subscribe — ${formatPrice(PREMIUM_MONTHLY_PRICE)}/month`
                  : 'Upgrade to Premium — pay now'}
            </button>

            {!onTrial && canStartTrial && (
              <p className="text-[11px] text-muted-2 mt-3 leading-relaxed">
                New accounts get a one-time 7-day Premium trial on first sign-in.
              </p>
            )}
          </>
        ) : (
          <p className="text-xs text-muted mt-6 leading-relaxed">{UI_COPY.premiumStoreNote}</p>
        )}

        <button onClick={handleRefresh} className="text-xs text-muted hover:text-white mt-3">
          Already paid? Refresh status
        </button>
      </div>
    </div>
  )
}
