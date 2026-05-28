import { create } from 'zustand'
import type { PurchasedProxyRecord } from '../env'
import type { ProxyListing } from '@shared/proxyStore'
import type { ProxyTestResult } from '@shared/proxyTest'
import { isProxyActive } from '@shared/proxyExpiry'
import { useAuthStore } from './authStore'
import { supabase } from '../lib/supabase'

interface ProxyStoreState {
  inventory: ProxyListing[]
  purchased: PurchasedProxyRecord[]
  loading: boolean
  inventoryLoading: boolean
  inventoryError: string | null
  fetchInventory: () => Promise<void>
  fetchPurchased: () => Promise<void>
  purchaseListing: (listing: ProxyListing) => Promise<PurchasedProxyRecord | null>
  testListing: (listing: ProxyListing) => Promise<ProxyTestResult>
  syncFromCloud: () => Promise<void>
}

function invokeErrorMessage(error: { message?: string } | null): string {
  return error?.message ?? 'Could not load proxy inventory'
}

export const useProxyStore = create<ProxyStoreState>((set, get) => ({
  inventory: [],
  purchased: [],
  loading: false,
  inventoryLoading: false,
  inventoryError: null,

  fetchInventory: async () => {
    set({ inventoryLoading: true, inventoryError: null })
    try {
      if (!supabase) {
        set({
          inventory: [],
          inventoryLoading: false,
          inventoryError: 'Supabase is not configured — proxy shop requires cloud connection.'
        })
        return
      }

      await supabase.functions.invoke('expire-proxies')
      const { data, error } = await supabase.functions.invoke('list-proxy-inventory')

      if (error) {
        set({
          inventory: [],
          inventoryLoading: false,
          inventoryError: invokeErrorMessage(error)
        })
        return
      }

      if (data?.error) {
        set({
          inventory: [],
          inventoryLoading: false,
          inventoryError: String(data.error)
        })
        return
      }

      const listings = Array.isArray(data?.listings) ? (data.listings as ProxyListing[]) : null
      if (!listings) {
        set({
          inventory: [],
          inventoryLoading: false,
          inventoryError: 'Invalid inventory response from server.'
        })
        return
      }

      set({ inventory: listings, inventoryLoading: false, inventoryError: null })
    } catch (err) {
      set({
        inventory: [],
        inventoryLoading: false,
        inventoryError: err instanceof Error ? err.message : 'Failed to load proxy inventory'
      })
    }
  },

  fetchPurchased: async () => {
    set({ loading: true })
    const purchased = await window.webcell.proxyStore.list()
    set({ purchased, loading: false })
  },

  syncFromCloud: async () => {
    const user = useAuthStore.getState().user
    if (!user || !supabase) return

    await supabase.functions.invoke('expire-proxies')

    const { data } = await supabase
      .from('purchased_proxies')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (data && data.length > 0) {
      await window.webcell.proxyStore.sync(
        data.map((row) => ({
          id: row.id,
          user_id: row.user_id,
          plan_id: row.plan_id,
          webshare_proxy_id: row.webshare_proxy_id ?? null,
          label: row.label,
          server: row.server,
          port: row.port,
          username: row.username,
          password: row.password,
          country: row.country,
          type: row.type,
          status: row.status,
          retail_price: row.retail_price,
          expires_at: row.expires_at,
          created_at: row.created_at
        }))
      )
    } else {
      await window.webcell.proxyStore.sync([])
    }
    await get().fetchPurchased()
    await get().fetchInventory()
  },

  purchaseListing: async (listing) => {
    const user = useAuthStore.getState().user
    const session = useAuthStore.getState().session

    if (!supabase) {
      throw new Error('Proxy purchases require Supabase to be configured.')
    }
    if (!user || !session) {
      throw new Error('Sign in to purchase proxies.')
    }

    const { data, error } = await supabase.functions.invoke('create-proxy-checkout', {
      body: {
        userId: user.id,
        email: user.email,
        planId: listing.planId,
        webshareProxyId: listing.id
      }
    })

    if (!error && data?.url) {
      await window.webcell.shell.openExternal(data.url)
      throw new Error('CHECKOUT_OPENED')
    }

    const { data: proxy, error: provError } = await supabase.functions.invoke('provision-proxy', {
      body: { planId: listing.planId, webshareProxyId: listing.id },
      headers: { Authorization: `Bearer ${session.access_token}` }
    })

    if (!provError && proxy) {
      const record = proxy as PurchasedProxyRecord
      await window.webcell.proxyStore.sync([record])
      await get().fetchPurchased()
      await get().fetchInventory()
      return record
    }

    throw new Error(provError?.message ?? 'Could not activate your proxy. Please try again or contact support.')
  },

  testListing: async (listing) => {
    if (!supabase) {
      throw new Error('Proxy tests require Supabase to be configured.')
    }

    const session = useAuthStore.getState().session
    if (!session) {
      throw new Error('Sign in to test proxies before buying.')
    }

    const { data, error } = await supabase.functions.invoke('test-proxy-listing', {
      body: { webshareProxyId: listing.id, planId: listing.planId },
      headers: { Authorization: `Bearer ${session.access_token}` }
    })

    if (error) {
      throw new Error(invokeErrorMessage(error))
    }
    if (data?.error) {
      throw new Error(String(data.error))
    }

    return data as ProxyTestResult
  }
}))

export type { ProxyListing }
