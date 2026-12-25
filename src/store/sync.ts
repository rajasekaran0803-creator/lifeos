import { create } from 'zustand'
import type { Session } from '@supabase/supabase-js'
import { supabase, supabaseRemote, syncConfigured } from '../lib/supabase'
import { syncOnce } from '../lib/sync'
import { db } from '../db'

export type SyncState = 'local' | 'signed-out' | 'idle' | 'syncing' | 'offline' | 'error'
interface S {
  session: Session | null; state: SyncState; lastSyncedAt: number | null; error: string | null
  init: () => void; syncNow: () => Promise<void>
  signIn: (email: string, password: string) => Promise<string | null>
  signUp: (email: string, password: string) => Promise<string | null>
  signOut: () => Promise<void>
}

let running = false, started = false
export const useSync = create<S>((set, get) => ({
  session: null, state: syncConfigured ? 'signed-out' : 'local', lastSyncedAt: null, error: null,

  init: () => {
    if (started || !supabase) return
    started = true
    supabase.auth.getSession().then(({ data }) => { set({ session: data.session, state: data.session ? 'idle' : 'signed-out' }); if (data.session) get().syncNow() })
    supabase.auth.onAuthStateChange((_e, session) => { set({ session, state: session ? 'idle' : 'signed-out' }); if (session) get().syncNow() })
    addEventListener('online', () => get().syncNow())
    setInterval(() => get().syncNow(), 60_000)
    // sync shortly after any local change
    let t: ReturnType<typeof setTimeout> | undefined
    for (const table of [db.tasks, db.habits, db.habitLogs, db.goals]) {
      table.hook('creating', () => { clearTimeout(t); t = setTimeout(() => get().syncNow(), 1500) })
      table.hook('updating', () => { clearTimeout(t); t = setTimeout(() => get().syncNow(), 1500) })
    }
  },

  syncNow: async () => {
    if (!supabase || !get().session || running) return
    if (!navigator.onLine) return set({ state: 'offline' })
    running = true; set({ state: 'syncing', error: null })
    try { await syncOnce(supabaseRemote); set({ state: 'idle', lastSyncedAt: Date.now() }) }
    catch (e) { set({ state: 'error', error: e instanceof Error ? e.message : String(e) }) }
    finally { running = false }
  },

  signIn: async (email, password) => { const { error } = await supabase!.auth.signInWithPassword({ email, password }); return error?.message ?? null },
  signUp: async (email, password) => {
    const { data, error } = await supabase!.auth.signUp({ email, password })
    if (error) return error.message
    return data.session ? null : 'Check your email to confirm your account, then sign in.'
  },
  signOut: async () => { await supabase!.auth.signOut() }
}))
