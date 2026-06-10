import { create } from 'zustand'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { activateAccountSession, clearAccountSession, resumeAccountSession } from '../lib/accountSession'
import type { User, Session } from '@supabase/supabase-js'

let trackedUserId: string | null | undefined

interface AuthState {
  user: User | null
  session: Session | null
  loading: boolean
  initialized: boolean
  isConfigured: boolean
  init: () => Promise<void>
  handleAuthSessionChange: (session: Session | null) => Promise<void>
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
    const user = data.session?.user ?? null
    trackedUserId = user?.id ?? null
    set({ session: data.session, user, initialized: true })

    if (user) {
      void resumeAccountSession().catch(console.error)
    }

    supabase.auth.onAuthStateChange((_event, session) => {
      void get().handleAuthSessionChange(session)
    })
  },

  handleAuthSessionChange: async (session: Session | null) => {
    const nextUser = session?.user ?? null
    const nextUserId = nextUser?.id ?? null
    const prevUserId = trackedUserId

    set({ session, user: nextUser })

    if (prevUserId === undefined) {
      trackedUserId = nextUserId
      return
    }

    if (nextUserId === prevUserId) return

    if (!nextUserId) {
      await clearAccountSession()
      trackedUserId = null
      return
    }

    await clearAccountSession()
    trackedUserId = nextUserId
    await activateAccountSession()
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
    await clearAccountSession()
    trackedUserId = null
    set({ user: null, session: null })
  },

  resetPassword: async (email) => {
    if (!supabase) return { error: 'Supabase not configured' }
    const { error } = await supabase.auth.resetPasswordForEmail(email)
    return error ? { error: error.message } : {}
  }
}))
