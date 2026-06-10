import { create } from 'zustand'
import type { AdminDashboardStats, AdminUserRow } from '@shared/adminDashboard'
import { useAuthStore } from './authStore'
import { supabase } from '../lib/supabase'

interface AdminDashboardState {
  stats: AdminDashboardStats | null
  users: AdminUserRow[]
  loading: boolean
  fetchDashboard: () => Promise<void>
}

export const useAdminDashboardStore = create<AdminDashboardState>((set) => ({
  stats: null,
  users: [],
  loading: false,

  fetchDashboard: async () => {
    const session = useAuthStore.getState().session
    if (!supabase || !session) return

    set({ loading: true })
    const { data, error } = await supabase.functions.invoke('admin-dashboard', {
      headers: { Authorization: `Bearer ${session.access_token}` }
    })

    if (!error && data?.users) {
      set({
        stats: data.stats as AdminDashboardStats,
        users: data.users as AdminUserRow[],
        loading: false
      })
    } else {
      set({ loading: false })
    }
  }
}))
