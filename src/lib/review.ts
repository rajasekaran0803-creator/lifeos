import type { Thought, Expense, Workout, Habit, HabitLog, GoodThing, JournalEntry, Task, Project } from '../db'
import { weekDays } from './period'
import { scheduledOn } from './habits'
import { earnings } from './freelance'
import { sumCents } from './expenses'

export interface WeekReview {
  planned: number; done: number; open: number
  habitDone: number; habitScheduled: number
  good: GoodThing[]; journalDays: number; avgMood?: number; avgEnergy?: number
  paid: number; workouts: number; spent: number; checkIns: number; positivePct: number
}
/** Everything the weekly review shows, computed from live (non-deleted) rows. `today` limits scheduled habits to days that have happened. */
export function weekReview(ws: string, today: string, d: { tasks: Task[]; habits: Habit[]; logs: HabitLog[]; good: GoodThing[]; journal: JournalEntry[]; projects: Project[]; workouts?: Workout[]; expenses?: Expense[]; thoughts?: Thought[] }): WeekReview {
  const days = weekDays(ws); const set = new Set(days)
  const wk = d.tasks.filter((t) => (t.dueDate ? set.has(t.dueDate) : t.horizon === 'week' && t.horizonKey === ws))
  const done = wk.filter((t) => t.status === 'done').length
  const past = days.filter((x) => x <= today)
  const habitScheduled = d.habits.filter((h) => !h.pausedAt).reduce((n, h) => n + past.filter((x) => scheduledOn(h.days, x) && x >= new Date(h.createdAt).toISOString().slice(0, 10)).length, 0)
  const live = new Set(d.habits.map((h) => h.id))
  const habitDone = d.logs.filter((l) => set.has(l.date) && live.has(l.habitId)).length
  const j = d.journal.filter((e) => set.has(e.date)); const avg = (k: 'mood' | 'energy') => { const v = j.map((e) => e[k]).filter((x): x is number => !!x); return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : undefined }
  const weekEndMs = new Date(days[6] + 'T23:59:59').getTime(), weekStartMs = new Date(days[0] + 'T00:00:00').getTime()
  const paid = earnings(d.projects.filter((p) => p.paidAt && p.paidAt >= weekStartMs && p.paidAt <= weekEndMs)).paid
  const th = d.thoughts ?? []; const tw = th.filter((t) => !t.deletedAt && set.has(t.date))
  return { checkIns: tw.length, positivePct: tw.length ? Math.round((tw.filter((t) => t.tone === 'positive').length / tw.length) * 100) : 0, spent: sumCents((d.expenses ?? []).filter((e) => set.has(e.date)).map((e) => e.amount)), workouts: (d.workouts ?? []).filter((w) => set.has(w.date)).length, planned: wk.length, done, open: wk.length - done, habitDone, habitScheduled, good: d.good.filter((g) => set.has(g.date)), journalDays: j.filter((e) => e.body.trim() || e.mood || e.gratitude.some(Boolean)).length, avgMood: avg('mood'), avgEnergy: avg('energy'), paid }
}
