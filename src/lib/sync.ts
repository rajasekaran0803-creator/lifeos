import type { Table } from 'dexie'
import { db } from '../db'

/** One row on the server. `data` holds the whole local record, so new modules need no server migration. */
export interface RemoteRow { id: string; kind: string; data: Record<string, unknown>; updated_at: number; deleted_at: number | null }
export interface Remote {
  pull(since: number): Promise<RemoteRow[]> // rows with updated_at > since, oldest first
  push(rows: RemoteRow[]): Promise<void> // upsert by id
}
interface Syncable { id: string; updatedAt: number; deletedAt?: number; dirty: 0 | 1 }
export interface Synced { kind: string; table: Table<any, string> }

export const syncedTables = (): Synced[] => [
  { kind: 'task', table: db.tasks }, { kind: 'habit', table: db.habits },
  { kind: 'habitLog', table: db.habitLogs }, { kind: 'goal', table: db.goals },
  { kind: 'grocery', table: db.groceryItems }, { kind: 'movie', table: db.movies },
  { kind: 'project', table: db.projects }, { kind: 'note', table: db.notes }, { kind: 'journal', table: db.journal },
  { kind: 'goodThing', table: db.goodThings }, { kind: 'learning', table: db.learning }, { kind: 'wish', table: db.wishes },
  { kind: 'workout', table: db.workouts }, { kind: 'workoutPlan', table: db.workoutPlans },
  { kind: 'expense', table: db.expenses }, { kind: 'budget', table: db.budgets },
  { kind: 'thought', table: db.thoughts }, { kind: 'alarm', table: db.alarms }
]

const LAST = 'lastSyncAt'
export const getLastSync = async () => ((await db.settings.get(LAST))?.value as number) ?? 0

export interface SyncResult { pulled: number; pushed: number }

/**
 * Last-write-wins by `updatedAt`. Deletes are soft (deletedAt) so they sync like edits.
 * 1. Push local dirty rows. 2. Pull everything changed on the server since the last sync and
 * apply a row only if it is newer than the local copy (a newer local edit stays dirty and wins next push).
 */
export async function syncOnce(remote: Remote, tables: Synced[] = syncedTables()): Promise<SyncResult> {
  let pushed = 0, pulled = 0
  const batch: RemoteRow[] = []
  const sent: { s: Synced; id: string; updatedAt: number }[] = []
  for (const s of tables) {
    for (const r of (await s.table.where('dirty').equals(1).toArray()) as Syncable[]) {
      const { dirty, ...data } = r as Syncable & Record<string, unknown>
      void dirty
      batch.push({ id: r.id, kind: s.kind, data, updated_at: r.updatedAt, deleted_at: r.deletedAt ?? null })
      sent.push({ s, id: r.id, updatedAt: r.updatedAt })
    }
  }
  if (batch.length) {
    await remote.push(batch); pushed = batch.length
    // Clear the dirty flag only if the row was not edited again while the push was in flight.
    for (const x of sent) await x.s.table.where('id').equals(x.id).and((r: Syncable) => r.updatedAt === x.updatedAt).modify({ dirty: 0 })
  }

  const since = await getLastSync()
  const rows = await remote.pull(since)
  let max = since
  for (const row of rows) {
    max = Math.max(max, row.updated_at)
    const s = tables.find((t) => t.kind === row.kind); if (!s) continue
    const local = (await s.table.get(row.id)) as Syncable | undefined
    if (local && local.updatedAt >= row.updated_at) continue
    await s.table.put({ ...row.data, id: row.id, updatedAt: row.updated_at, deletedAt: row.deleted_at ?? undefined, dirty: 0 })
    pulled++
  }
  if (max > since) await db.settings.put({ key: LAST, value: max })
  return { pulled, pushed }
}
