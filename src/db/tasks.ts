import { db, newId, type Priority, type Status, type Task } from './index'
import { parseQuickAdd } from '../lib/parse'
import { nextDue } from '../lib/recur'
import { todayISO } from '../lib/date'

export async function createTask(input: Partial<Task> & { title: string }) {
  const now = Date.now()
  const t: Task = {
    id: newId(), status: input.dueDate ? 'todo' : 'inbox', priority: 'none', tags: [],
    ...input, createdAt: now, updatedAt: now, dirty: 1
  }
  await db.tasks.add(t)
  return t
}
export async function quickAdd(text: string, defaults: Partial<Task> = {}) {
  const p = parseQuickAdd(text)
  if (!p.title) return null
  const base = p.dueDate ? {} : defaults
  return createTask({ ...base, title: p.title, dueDate: p.dueDate ?? base.dueDate, startTime: p.startTime, priority: p.priority ?? 'none', tags: p.tags, durationMin: p.durationMin })
}
export const updateTask = (id: string, patch: Partial<Task>) =>
  db.tasks.update(id, { ...patch, updatedAt: Date.now(), dirty: 1 })
/** Completing a repeating task creates the next one (same title, tags, project…, next date). */
export async function setStatus(id: string, status: Status) {
  const t = await db.tasks.get(id)
  await updateTask(id, { status, completedAt: status === 'done' ? Date.now() : undefined })
  if (t && status === 'done' && t.status !== 'done' && t.recurrence && t.dueDate) {
    await createTask({ title: t.title, notes: t.notes, priority: t.priority, tags: t.tags, goalId: t.goalId, projectId: t.projectId, startTime: t.startTime, durationMin: t.durationMin, recurrence: t.recurrence, status: 'todo', dueDate: nextDue(t.dueDate, t.recurrence, todayISO()) })
  }
}
export const setPriority = (id: string, priority: Priority) => updateTask(id, { priority })
/** Soft delete so sync and undo can work later. */
export const deleteTask = (id: string) => updateTask(id, { deletedAt: Date.now() })
export const restoreTask = (id: string) => updateTask(id, { deletedAt: undefined })
