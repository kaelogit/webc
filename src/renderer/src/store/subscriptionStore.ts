import { create } from 'zustand'
import {
  supabase,
  hasPremiumAccess,
  isPaidPremium,
  trialDaysLeft,
  canStartPremiumTrial,
  type SubscriptionRow
} from '../lib/supabase'
import { getClientAdminEmails, isAdminEmail } from '@shared/admin'
import { useAuthStore } from './authStore'

function resolveSubscriptionAccess(
  sub: SubscriptionRow | null,
  email: string | undefined
): {
  isPremium: boolean
  isPaidPremium: boolean
  trialDaysRemaining: number | null
  canStartTrial: boolean
} {
  if (isAdminEmail(email, getClientAdminEmails())) {
    return { isPremium: true, isPaidPremium: true, trialDaysRemaining: null, canStartTrial: false }
  }
  if (!sub) {
    return { isPremium: false, isPaidPremium: false, trialDaysRemaining: null, canStartTrial: false }
  }
  const paid = isPaidPremium(sub)
  const trialing = trialDaysLeft(sub) != null && (sub.status === 'trialing')
  return {
    isPremium: hasPremiumAccess(sub),
    isPaidPremium: paid,
    trialDaysRemaining: trialing ? trialDaysLeft(sub) : null,
    canStartTrial: canStartPremiumTrial(sub)
  }
}

interface SubscriptionState {
  subscription: SubscriptionRow | null
  isPremium: boolean
  isPaidPremium: boolean
  trialDaysRemaining: number | null
  canStartTrial: boolean
  loading: boolean
  fetchSubscription: () => Promise<void>
  startPremiumTrial: () => Promise<{ error?: string }>
  syncPremiumToMain: () => Promise<void>
  reset: () => void
}

export const useSubscriptionStore = create<SubscriptionState>((set, get) => ({
  subscription: null,
  isPremium: false,
  isPaidPremium: false,
  trialDaysRemaining: null,
  canStartTrial: false,
  loading: false,

  fetchSubscription: async () => {
    const user = useAuthStore.getState().user
    if (!user || !supabase) {
      set({
        subscription: null,
        isPremium: false,
        isPaidPremium: false,
        trialDaysRemaining: null,
        canStartTrial: false
      })
      await get().syncPremiumToMain()
      return
    }

    set({ loading: true })

    const session = useAuthStore.getState().session
    if (session) {
      await supabase.functions.invoke('expire-subscriptions', {
        headers: { Authorization: `Bearer ${session.access_token}` }
      })
    }

    const { data, error } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle()

    if (error || !data) {
      const access = resolveSubscriptionAccess(null, user.email)
      set({ subscription: null, ...access, loading: false })
    } else {
      const sub = data as SubscriptionRow
      const access = resolveSubscriptionAccess(sub, user.email)
      set({ subscription: sub, ...access, loading: false })
    }
    await get().syncPremiumToMain()
  },

  startPremiumTrial: async () => {
    const session = useAuthStore.getState().session
    if (!supabase || !session) return { error: 'Sign in required' }

    const { data, error } = await supabase.functions.invoke('start-premium-trial', {
      headers: { Authorization: `Bearer ${session.access_token}` }
    })

    if (error) return { error: error.message }
    if (data?.error) return { error: data.error as string }

    await get().fetchSubscription()
    return {}
  },

  syncPremiumToMain: async () => {
    await window.webcell.license.setPremium(get().isPremium)
  },

  reset: () => {
    set({
      subscription: null,
      isPremium: false,
      isPaidPremium: false,
      trialDaysRemaining: null,
      canStartTrial: false,
      loading: false
    })
    void window.webcell.license.setPremium(false)
  }
}))
