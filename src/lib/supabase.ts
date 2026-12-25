import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Remote, RemoteRow } from './sync'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
export const syncConfigured = Boolean(url && key)
export const supabase: SupabaseClient | null = syncConfigured ? createClient(url!, key!, { auth: { persistSession: true, autoRefreshToken: true } }) : null

const PAGE = 1000
export const supabaseRemote: Remote = {
  async pull(since) {
    const seen = new Map<string, RemoteRow>()
    let from = since, first = true
    for (;;) {
      // After the first page use >= so rows sharing the last timestamp are not skipped; ids de-duplicate.
      const q = supabase!.from('records').select('id,kind,data,updated_at,deleted_at')
      const { data, error } = await (first ? q.gt('updated_at', from) : q.gte('updated_at', from)).order('updated_at').order('id').limit(PAGE)
      if (error) throw error
      const rows = (data ?? []) as RemoteRow[]
      const before = seen.size
      for (const r of rows) seen.set(r.id, r)
      if (rows.length < PAGE || seen.size === before) break
      from = rows[rows.length - 1].updated_at; first = false
    }
    return [...seen.values()].sort((a, b) => a.updated_at - b.updated_at)
  },
  async push(rows) {
    for (let i = 0; i < rows.length; i += 500) {
      const { error } = await supabase!.from('records').upsert(rows.slice(i, i + 500), { onConflict: 'user_id,id' })
      if (error) throw error
    }
  }
}
