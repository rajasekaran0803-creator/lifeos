import { db, newId, type JournalEntry, type Note, type Project } from './index'
import { todayISO } from '../lib/date'

const now = () => Date.now()

// ---- Projects
export async function createProject(name: string, p: Partial<Project> = {}) {
  const t = now()
  const pr: Project = { status: 'planned', color: 'lime', ...p, id: newId(), name: name.trim(), createdAt: t, updatedAt: t, dirty: 1 }
  await db.projects.add(pr); return pr
}
export const updateProject = (id: string, p: Partial<Project>) => db.projects.update(id, { ...p, updatedAt: now(), dirty: 1 })
export const deleteProject = (id: string) => updateProject(id, { deletedAt: now() })
export const restoreProject = (id: string) => updateProject(id, { deletedAt: undefined })

// ---- Notes
export const VERSION_GAP_MS = 5 * 60_000, MAX_VERSIONS = 15

export async function createNote(p: Partial<Note> = {}) {
  const t = now()
  const n: Note = { title: '', body: '', tags: [], pinned: false, favorite: false, versions: [], ...p, id: newId(), createdAt: t, updatedAt: t, dirty: 1 }
  await db.notes.add(n); return n
}
/** Saves title/body (force = always keep the old text, used by Restore). Before overwriting, snapshots the previous text if the last snapshot is older than 5 minutes (max 15 kept). */
export async function saveNoteText(id: string, title: string, body: string, at = now(), force = false) {
  const n = await db.notes.get(id); if (!n) return
  if (n.title === title && n.body === body) return
  let versions = n.versions
  const last = versions[versions.length - 1]
  if ((n.body || n.title) && (force || !last || at - last.at >= VERSION_GAP_MS)) versions = [...versions, { at, title: n.title, body: n.body }].slice(-MAX_VERSIONS)
  await db.notes.update(id, { title, body, versions, updatedAt: at, dirty: 1 })
}
export const updateNote = (id: string, p: Partial<Note>) => db.notes.update(id, { ...p, updatedAt: now(), dirty: 1 })
export const deleteNote = (id: string) => updateNote(id, { deletedAt: now() })
export const restoreNote = (id: string) => updateNote(id, { deletedAt: undefined })

// ---- Journal (one entry per date; if two devices both created one, the newest wins on read)
export async function getOrCreateEntry(date = todayISO()): Promise<JournalEntry> {
  const rows = (await db.journal.where('date').equals(date).toArray()).filter((e) => !e.deletedAt).sort((a, b) => b.updatedAt - a.updatedAt)
  if (rows[0]) return rows[0]
  const t = now()
  const e: JournalEntry = { id: newId(), date, body: '', gratitude: ['', '', ''], createdAt: t, updatedAt: t, dirty: 1 }
  await db.journal.add(e); return e
}
export const updateEntry = (id: string, p: Partial<JournalEntry>) => db.journal.update(id, { ...p, updatedAt: now(), dirty: 1 })
export async function appendToToday(line: string) {
  const e = await getOrCreateEntry()
  const stamp = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  await updateEntry(e.id, { body: (e.body ? e.body.trimEnd() + '\n\n' : '') + `${stamp} — ${line.trim()}` })
}
