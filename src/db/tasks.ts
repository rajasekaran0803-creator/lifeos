import { db, newId, type Priority, type Status, type Task } from './index'
import { parseQuickAdd } from '../lib/parse'

export async function createTask(input: Partial<Task> & { title: string }) {
  const now = Date.now()
  const t: Task = {
    id: newId(), status: input.dueDate ? 'todo' : 'inbox', priority: 'none', tags: [],
    ...input, createdAt: now, updatedAt: now, dirty: 1
  }
  await db.tasks.add(t)
  return t
}
export async function quickAdd(text: string) {
  const p = parseQuickAdd(text)
  if (!p.title) return null
  return createTask({ title: p.title, dueDate: p.dueDate, startTime: p.startTime, priority: p.priority ?? 'none', tags: p.tags, durationMin: p.durationMin })
}
export const updateTask = (id: string, patch: Partial<Task>) =>
  db.tasks.update(id, { ...patch, updatedAt: Date.now(), dirty: 1 })
export const setStatus = (id: string, status: Status) =>
  updateTask(id, { status, completedAt: status === 'done' ? Date.now() : undefined })
export const setPriority = (id: string, priority: Priority) => updateTask(id, { priority })
/** Soft delete so sync and undo can work later. */
export const deleteTask = (id: string) => updateTask(id, { deletedAt: Date.now() })
export const restoreTask = (id: string) => updateTask(id, { deletedAt: undefined })
