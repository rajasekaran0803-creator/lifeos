import { create } from 'zustand'
import type { Session } from '@supabase/supabase-js'
import { supabase, supabaseRemote, syncConfigured } from '../lib/supabase'
import { syncOnce, syncedTables } from '../lib/sync'

export type SyncState = 'local' | 'signed-out' | 'idle' | 'syncing' | 'offline' | 'error'
interface S {
  ready: boolean; recovery: boolean; skipped: boolean
  session: Session | null; state: SyncState; lastSyncedAt: number | null; error: string | null
  init: () => void; syncNow: () => Promise<void>
  signIn: (email: string, password: string) => Promise<string | null>
  signUp: (email: string, password: string) => Promise<string | null>
  signOut: () => Promise<void>
  skipLogin: () => void
  resetPassword: (email: string) => Promise<string | null>
  setNewPassword: (password: string) => Promise<string | null>
}

const SKIP = 'lifeos-skip-login'
const readSkip = () => { try { return localStorage.getItem(SKIP) === '1' } catch { return false } }
const writeSkip = (on: boolean) => { try { on ? localStorage.setItem(SKIP, '1') : localStorage.removeItem(SKIP) } catch { /* private mode */ } }

let running = false, started = false
export const useSync = create<S>((set, get) => ({
  ready: !syncConfigured, recovery: false, skipped: readSkip(), session: null, state: syncConfigured ? 'signed-out' : 'local', lastSyncedAt: null, error: null,

  init: () => {
    if (started || !supabase) return
    started = true
    supabase.auth.getSession().then(({ data }) => { set({ ready: true, session: data.session, state: data.session ? 'idle' : 'signed-out' }); if (data.session) get().syncNow() })
    supabase.auth.onAuthStateChange((e, session) => { set({ ready: true, session, state: session ? 'idle' : 'signed-out', ...(e === 'PASSWORD_RECOVERY' ? { recovery: true } : {}) }); if (session) get().syncNow() })
    addEventListener('online', () => get().syncNow())
    setInterval(() => get().syncNow(), 60_000)
    // sync shortly after any local change
    let t: ReturnType<typeof setTimeout> | undefined
    for (const table of syncedTables().map((x) => x.table)) {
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
  signOut: async () => { writeSkip(false); set({ skipped: false }); await supabase!.auth.signOut() },
  skipLogin: () => { writeSkip(true); set({ skipped: true }) },
  resetPassword: async (email) => { const { error } = await supabase!.auth.resetPasswordForEmail(email, { redirectTo: location.origin + import.meta.env.BASE_URL }); return error?.message ?? null },
  setNewPassword: async (password) => { const { error } = await supabase!.auth.updateUser({ password }); if (!error) set({ recovery: false }); return error?.message ?? null }
}))
