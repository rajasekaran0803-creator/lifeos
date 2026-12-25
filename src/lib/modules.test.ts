import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../db'
import { createNote, saveNoteText, appendToToday, getOrCreateEntry, VERSION_GAP_MS } from '../db/modules'
import { toggleCheckbox, wikiLinks } from './markdown'

describe('markdown helpers', () => {
  it('toggles only the chosen checklist line', () => {
    expect(toggleCheckbox('- [ ] a\n- [ ] b', 1)).toBe('- [ ] a\n- [x] b')
    expect(toggleCheckbox('- [x] a', 0)).toBe('- [ ] a')
  })
  it('finds [[links]]', () => { expect(wikiLinks('see [[Plan]] and [[ Ideas ]]')).toEqual(['Plan', 'Ideas']) })
})

describe('note versions', () => {
  beforeEach(async () => { await db.notes.clear() })
  it('snapshots the old text only after the gap, and caps the history', async () => {
    const n = await createNote({ title: 'T', body: 'one' })
    const t0 = Date.now()
    await saveNoteText(n.id, 'T', 'two', t0)
    expect((await db.notes.get(n.id))!.versions.map((v) => v.body)).toEqual(['one'])
    await saveNoteText(n.id, 'T', 'three', t0 + 1000) // within 5 min: no new snapshot
    expect((await db.notes.get(n.id))!.versions).toHaveLength(1)
    await saveNoteText(n.id, 'T', 'four', t0 + VERSION_GAP_MS + 2000)
    expect((await db.notes.get(n.id))!.versions.map((v) => v.body)).toEqual(['one', 'three'])
    for (let i = 0; i < 30; i++) await saveNoteText(n.id, 'T', 'x' + i, t0 + (i + 2) * 2 * VERSION_GAP_MS)
    expect((await db.notes.get(n.id))!.versions.length).toBeLessThanOrEqual(15)
  })
  it('does nothing when text is unchanged', async () => {
    const n = await createNote({ title: 'T', body: 'same' }); const u = (await db.notes.get(n.id))!.updatedAt
    await new Promise((r) => setTimeout(r, 3)); await saveNoteText(n.id, 'T', 'same')
    expect((await db.notes.get(n.id))!.updatedAt).toBe(u)
  })
})

describe('journal', () => {
  beforeEach(async () => { await db.journal.clear() })
  it('one entry per day, quick capture appends', async () => {
    await appendToToday('first'); await appendToToday('second')
    const rows = await db.journal.toArray()
    expect(rows).toHaveLength(1); expect(rows[0].body).toMatch(/first[\s\S]*second/)
    expect((await getOrCreateEntry()).id).toBe(rows[0].id)
  })
})
