import { create } from 'zustand'
import type { ProxyReportRecord } from '@shared/admin'
import { useAuthStore } from './authStore'
import { supabase } from '../lib/supabase'

export interface AdminReportRow extends ProxyReportRecord {
  purchased_proxies?: {
    server: string
    port: string
    username: string
    password: string
    country: string
    type: string
    plan_id: string
    created_at: string
  } | null
}

interface AdminStoreState {
  reports: AdminReportRow[]
  loading: boolean
  fetchReports: (status?: string) => Promise<void>
  replaceProxy: (reportId: string, adminNote?: string) => Promise<string>
  updateReport: (reportId: string, status: string, adminNote?: string) => Promise<void>
}

export const useAdminStore = create<AdminStoreState>((set, get) => ({
  reports: [],
  loading: false,

  fetchReports: async (status = 'open') => {
    const session = useAuthStore.getState().session
    if (!supabase || !session) return

    set({ loading: true })
    const { data, error } = await supabase.functions.invoke('admin-list-reports', {
      body: { status },
      headers: { Authorization: `Bearer ${session.access_token}` }
    })

    if (!error && data?.reports) {
      set({ reports: data.reports as AdminReportRow[], loading: false })
    } else {
      set({ loading: false })
    }
  },

  replaceProxy: async (reportId, adminNote) => {
    const session = useAuthStore.getState().session
    if (!supabase || !session) throw new Error('Not signed in')

    const { data, error } = await supabase.functions.invoke('admin-replace-proxy', {
      body: { reportId, adminNote },
      headers: { Authorization: `Bearer ${session.access_token}` }
    })

    if (error) throw new Error(error.message ?? 'Replacement failed')
    if (data?.error) throw new Error(data.error)

    await get().fetchReports('all')
    return data?.message ?? 'Proxy replaced'
  },

  updateReport: async (reportId, status, adminNote) => {
    const session = useAuthStore.getState().session
    if (!supabase || !session) throw new Error('Not signed in')

    const { error } = await supabase.functions.invoke('admin-update-report', {
      body: { reportId, status, adminNote },
      headers: { Authorization: `Bearer ${session.access_token}` }
    })

    if (error) throw new Error(error.message)
    await get().fetchReports('all')
  }
}))
