import { db, newId, type Goal, type Habit } from './index'

const stamp = () => Date.now()

export async function createHabit(name: string, days: number[], goalId?: string) {
  const now = stamp()
  const h: Habit = { id: newId(), name: name.trim(), days, goalId, createdAt: now, updatedAt: now, dirty: 1 }
  await db.habits.add(h); return h
}
export const updateHabit = (id: string, p: Partial<Habit>) => db.habits.update(id, { ...p, updatedAt: stamp(), dirty: 1 })
export const deleteHabit = (id: string) => updateHabit(id, { deletedAt: stamp() })
export const restoreHabit = (id: string) => updateHabit(id, { deletedAt: undefined })

/** Check or un-check a day. Un-check soft-deletes every live row for that day (there can be duplicates after a two-device sync). */
export async function toggleCheckin(habitId: string, date: string) {
  await db.transaction('rw', db.habitLogs, async () => {
    const rows = await db.habitLogs.where('[habitId+date]').equals([habitId, date]).toArray()
    const live = rows.filter((r) => !r.deletedAt)
    const now = stamp()
    if (live.length) { for (const r of live) await db.habitLogs.update(r.id, { deletedAt: now, updatedAt: now, dirty: 1 }) }
    else if (rows.length) await db.habitLogs.update(rows[0].id, { deletedAt: undefined, updatedAt: now, dirty: 1 })
    else await db.habitLogs.add({ id: newId(), habitId, date, createdAt: now, updatedAt: now, dirty: 1 })
  })
}

export async function createGoal(g: Pick<Goal, 'title' | 'area'> & Partial<Goal>) {
  const now = stamp()
  const goal: Goal = { milestones: [], ...g, id: newId(), createdAt: now, updatedAt: now, dirty: 1 }
  await db.goals.add(goal); return goal
}
export const updateGoal = (id: string, p: Partial<Goal>) => db.goals.update(id, { ...p, updatedAt: stamp(), dirty: 1 })
export const deleteGoal = (id: string) => updateGoal(id, { deletedAt: stamp() })
export const restoreGoal = (id: string) => updateGoal(id, { deletedAt: undefined })
