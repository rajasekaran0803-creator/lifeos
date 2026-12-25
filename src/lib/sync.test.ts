import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../db'
import { createTask, deleteTask, updateTask } from '../db/tasks'
import { syncOnce, type Remote, type RemoteRow } from './sync'

/** In-memory stand-in for the server table. Each device shares it. */
class FakeRemote implements Remote {
  rows = new Map<string, RemoteRow>()
  async pull(since: number) { return [...this.rows.values()].filter((r) => r.updated_at > since).sort((a, b) => a.updated_at - b.updated_at) }
  async push(rows: RemoteRow[]) { for (const r of rows) { const o = this.rows.get(r.id); if (!o || o.updated_at <= r.updated_at) this.rows.set(r.id, r) } }
}
const reset = async () => { await db.tasks.clear(); await db.settings.clear() }
const wait = (ms = 3) => new Promise((r) => setTimeout(r, ms))

describe('syncOnce', () => {
  beforeEach(reset)

  it('pushes new local tasks and clears dirty', async () => {
    const remote = new FakeRemote()
    const t = await createTask({ title: 'A' })
    const r = await syncOnce(remote)
    expect(r.pushed).toBe(1); expect(remote.rows.get(t.id)?.data.title).toBe('A')
    expect((await db.tasks.get(t.id))!.dirty).toBe(0)
  })

  it('a second device receives tasks, edits and deletes', async () => {
    const remote = new FakeRemote()
    const t = await createTask({ title: 'Buy milk' }); await syncOnce(remote)
    // "Device B": wipe local state and sync
    await reset(); await syncOnce(remote)
    expect((await db.tasks.get(t.id))?.title).toBe('Buy milk')
    await wait(); await updateTask(t.id, { title: 'Buy oat milk' }); await syncOnce(remote)
    await wait(); await deleteTask(t.id); await syncOnce(remote)
    await reset(); await syncOnce(remote)
    expect((await db.tasks.get(t.id))?.deletedAt).toBeTruthy()
  })

  it('newer remote edit overwrites older local copy; newer local edit is kept', async () => {
    const remote = new FakeRemote()
    const t = await createTask({ title: 'v1' }); await syncOnce(remote)
    remote.rows.set(t.id, { ...remote.rows.get(t.id)!, data: { ...remote.rows.get(t.id)!.data, title: 'from other device' }, updated_at: Date.now() + 1000 })
    await syncOnce(remote)
    expect((await db.tasks.get(t.id))!.title).toBe('from other device')
    await db.tasks.update(t.id, { title: 'local newest', updatedAt: Date.now() + 5000, dirty: 1 })
    await syncOnce(remote)
    expect(remote.rows.get(t.id)!.data.title).toBe('local newest')
  })

  it('does not clear dirty when the task changed during the push', async () => {
    const t = await createTask({ title: 'x' })
    const remote = new FakeRemote()
    const slow: Remote = { pull: (s) => remote.pull(s), push: async (rows) => { await remote.push(rows); await wait(); await updateTask(t.id, { title: 'edited mid-push' }) } }
    await syncOnce(slow)
    expect((await db.tasks.get(t.id))!.dirty).toBe(1)
  })
})

import { describeError } from './supabase'
describe('describeError', () => {
  it('turns Supabase error objects into readable text', () => {
    expect(describeError({ message: 'permission denied', code: '42501', hint: 'Check RLS' })).toBe('permission denied Hint: Check RLS (42501)')
    expect(describeError({})).toBe('Unknown error')
  })
})
