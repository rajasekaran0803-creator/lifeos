import type { Goal } from '../db'

export const goalProgress = (g: Pick<Goal, 'milestones' | 'target' | 'current'>): number => {
  if (g.milestones.length) return Math.round((g.milestones.filter((m) => m.done).length / g.milestones.length) * 100)
  if (g.target && g.target > 0) return Math.max(0, Math.min(100, Math.round(((g.current ?? 0) / g.target) * 100)))
  return 0
}

export type GoalStatus = 'done' | 'on-track' | 'behind' | 'no-date'
/** Behind = progress is more than 15 points below the share of time already used between creation and due date. */
export function goalStatus(g: Goal, now = Date.now()): GoalStatus {
  const p = goalProgress(g)
  if (g.completedAt || p >= 100) return 'done'
  if (!g.dueDate) return 'no-date'
  const start = g.createdAt, end = new Date(g.dueDate + 'T23:59:59').getTime()
  if (end <= start) return now > end ? 'behind' : 'on-track'
  const elapsed = Math.max(0, Math.min(100, ((now - start) / (end - start)) * 100))
  return p + 15 < elapsed ? 'behind' : 'on-track'
}
