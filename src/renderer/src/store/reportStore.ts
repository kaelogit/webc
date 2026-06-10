import { create } from 'zustand'
import type { ProxyReportRecord } from '@shared/admin'
import { supabase } from '../lib/supabase'

interface ReportState {
  myReports: ProxyReportRecord[]
  loading: boolean
  fetchMyReports: () => Promise<void>
}

export const useReportStore = create<ReportState>((set) => ({
  myReports: [],
  loading: false,

  fetchMyReports: async () => {
    if (!supabase) return
    set({ loading: true })
    const { data, error } = await supabase
      .from('proxy_reports')
      .select('*')
      .order('created_at', { ascending: false })

    if (!error && data) {
      set({ myReports: data as ProxyReportRecord[], loading: false })
    } else {
      set({ loading: false })
    }
  }
}))
