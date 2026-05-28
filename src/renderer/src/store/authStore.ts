import { create } from 'zustand'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import type { User, Session } from '@supabase/supabase-js'

interface AuthState {
  user: User | null
  session: Session | null
  loading: boolean
  initialized: boolean
  isConfigured: boolean
  init: () => Promise<void>
  signUp: (email: string, password: string, name: string) => Promise<{ error?: string }>
  signIn: (email: string, password: string) => Promise<{ error?: string }>
  signOut: () => Promise<void>
  resetPassword: (email: string) => Promise<{ error?: string }>
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  session: null,
  loading: false,
  initialized: false,
  isConfigured: isSupabaseConfigured,

  init: async () => {
    if (!isSupabaseConfigured || !supabase) {
      set({ initialized: true })
      return
    }

    const { data } = await supabase.auth.getSession()
    set({ session: data.session, user: data.session?.user ?? null, initialized: true })

    supabase.auth.onAuthStateChange((_event, session) => {
      set({ session, user: session?.user ?? null })
    })
  },

  signUp: async (email, password, name) => {
    if (!supabase) return { error: 'Supabase not configured' }
    set({ loading: true })
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: name } }
    })
    set({ loading: false })
    return error ? { error: error.message } : {}
  },

  signIn: async (email, password) => {
    if (!supabase) return { error: 'Supabase not configured' }
    set({ loading: true })
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    set({ loading: false })
    return error ? { error: error.message } : {}
  },

  signOut: async () => {
    if (supabase) await supabase.auth.signOut()
    set({ user: null, session: null })
  },

  resetPassword: async (email) => {
    if (!supabase) return { error: 'Supabase not configured' }
    const { error } = await supabase.auth.resetPasswordForEmail(email)
    return error ? { error: error.message } : {}
  }
}))
