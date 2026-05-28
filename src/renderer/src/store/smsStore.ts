import { create } from 'zustand'
import type { SmsActivation, SmsCountryListing, SmsServiceListing } from '@shared/smsStore'
import { SMS_CREDIT_PACKS } from '@shared/pricing'
import { useAuthStore } from './authStore'
import { supabase } from '../lib/supabase'

function authHeaders() {
  const session = useAuthStore.getState().session
  return session ? { Authorization: `Bearer ${session.access_token}` } : undefined
}

interface SmsStoreState {
  walletBalance: number
  services: SmsServiceListing[]
  countries: SmsCountryListing[]
  selectedService: SmsServiceListing | null
  selectedCountry: SmsCountryListing | null
  activations: SmsActivation[]
  history: SmsActivation[]
  loading: boolean
  servicesLoading: boolean
  countriesLoading: boolean
  activating: boolean
  error: string | null
  fetchWalletAndServices: () => Promise<void>
  fetchCountries: (serviceId: string) => Promise<void>
  selectService: (service: SmsServiceListing | null) => void
  selectCountry: (country: SmsCountryListing | null) => void
  purchaseCreditPack: (packId: string) => Promise<void>
  activateNumber: () => Promise<SmsActivation | null>
  pollActivations: (activationId?: string) => Promise<void>
  cancelActivation: (activationId: string) => Promise<void>
  fetchHistory: () => Promise<void>
  refreshAll: () => Promise<void>
  fetchWalletBalance: () => Promise<void>
}

export const useSmsStore = create<SmsStoreState>((set, get) => ({
  walletBalance: 0,
  services: [],
  countries: [],
  selectedService: null,
  selectedCountry: null,
  activations: [],
  history: [],
  loading: false,
  servicesLoading: false,
  countriesLoading: false,
  activating: false,
  error: null,

  fetchWalletAndServices: async () => {
    if (!supabase) {
      set({ error: 'Supabase is not configured.', services: [] })
      return
    }
    set({ servicesLoading: true, error: null })
    await supabase.functions.invoke('expire-sms-activations')
    const { data, error } = await supabase.functions.invoke('list-sms-services', {
      headers: authHeaders()
    })
    if (error || data?.error) {
      set({
        servicesLoading: false,
        error: data?.error ?? error?.message ?? 'Failed to load SMS services'
      })
      return
    }
    set({
      services: (data?.services ?? []) as SmsServiceListing[],
      walletBalance: data?.walletBalance ?? get().walletBalance,
      servicesLoading: false
    })
  },

  fetchCountries: async (serviceId) => {
    if (!supabase) return
    set({ countriesLoading: true, error: null, countries: [], selectedCountry: null })
    const { data, error } = await supabase.functions.invoke('list-sms-countries', {
      body: { service: serviceId }
    })
    if (error || data?.error) {
      set({
        countriesLoading: false,
        error: data?.error ?? error?.message ?? 'Failed to load countries'
      })
      return
    }
    set({
      countries: (data?.countries ?? []) as SmsCountryListing[],
      countriesLoading: false
    })
  },

  selectService: (service) => {
    set({ selectedService: service, selectedCountry: null, countries: [] })
    if (service) void get().fetchCountries(service.id)
  },

  selectCountry: (country) => set({ selectedCountry: country }),

  purchaseCreditPack: async (packId) => {
    const user = useAuthStore.getState().user
    if (!supabase || !user) throw new Error('Sign in to buy SMS credits.')
    const pack = SMS_CREDIT_PACKS.find((p) => p.id === packId)
    if (!pack) throw new Error('Invalid credit pack.')

    const { data, error } = await supabase.functions.invoke('create-sms-credits-checkout', {
      body: { userId: user.id, email: user.email, packId }
    })
    if (error) throw new Error(error.message)
    if (data?.url) {
      await window.webcell.shell.openExternal(data.url)
      throw new Error('CHECKOUT_OPENED')
    }
    throw new Error('Checkout unavailable')
  },

  activateNumber: async () => {
    const service = get().selectedService
    const country = get().selectedCountry
    if (!supabase || !service || !country) throw new Error('Select a service and country first.')

    set({ activating: true, error: null })
    try {
      const { data, error } = await supabase.functions.invoke('activate-sms-number', {
        body: { service: service.id, country: country.country },
        headers: authHeaders()
      })
      if (error) throw new Error(error.message)
      if (data?.error) {
        if (data.error === 'INSUFFICIENT_CREDITS') {
          throw new Error(`Need ${data.creditsRequired} credits (you have ${data.balance}). Buy a credit pack first.`)
        }
        throw new Error(String(data.error))
      }
      const activation = data.activation as SmsActivation
      set({
        walletBalance: data.balance ?? get().walletBalance,
        activations: [activation, ...get().activations.filter((a) => a.id !== activation.id)],
        activating: false
      })
      return activation
    } catch (err) {
      set({ activating: false })
      throw err
    }
  },

  pollActivations: async (activationId) => {
    if (!supabase) return
    const { data, error } = await supabase.functions.invoke('poll-sms-activation', {
      body: activationId ? { activationId } : {},
      headers: authHeaders()
    })
    if (error || data?.error) return

    if (activationId && data?.activation) {
      const updated = data.activation as SmsActivation
      set({
        walletBalance: data.balance ?? get().walletBalance,
        activations: get().activations.map((a) => (a.id === updated.id ? updated : a))
      })
      if (updated.status !== 'pending') {
        await get().fetchHistory()
      }
      return
    }

    set({
      walletBalance: data?.balance ?? get().walletBalance,
      activations: (data?.activations ?? []) as SmsActivation[]
    })
  },

  cancelActivation: async (activationId) => {
    if (!supabase) return
    const { data, error } = await supabase.functions.invoke('cancel-sms-activation', {
      body: { activationId },
      headers: authHeaders()
    })
    if (error) throw new Error(error.message)
    if (data?.error) throw new Error(String(data.error))
    const activation = data.activation as SmsActivation
    set({
      walletBalance: data.balance ?? get().walletBalance,
      activations: get().activations.filter((a) => a.id !== activationId)
    })
    await get().fetchHistory()
    await get().fetchWalletAndServices()
  },

  fetchHistory: async () => {
    const user = useAuthStore.getState().user
    if (!user || !supabase) return
    const { data } = await supabase
      .from('sms_activations')
      .select('*')
      .eq('user_id', user.id)
      .neq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(100)
    set({ history: (data ?? []) as SmsActivation[] })
  },

  refreshAll: async () => {
    set({ loading: true })
    await get().fetchWalletAndServices()
    await get().pollActivations()
    await get().fetchHistory()
    set({ loading: false })
  },

  fetchWalletBalance: async () => {
    const user = useAuthStore.getState().user
    if (!user || !supabase) return
    const { data } = await supabase.from('sms_wallets').select('credit_balance').eq('user_id', user.id).maybeSingle()
    if (data) set({ walletBalance: data.credit_balance ?? 0 })
  }
}))

export type { SmsServiceListing, SmsCountryListing, SmsActivation }
