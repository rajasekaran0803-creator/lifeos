import { addDays, toISO } from './date'

/** Monday (ISO date) of the week containing `iso`. */
export function weekStart(iso: string) {
  const d = new Date(iso + 'T00:00:00'); const dow = (d.getDay() + 6) % 7
  return toISO(addDays(d, -dow))
}
export const weekDays = (startISO: string) => Array.from({ length: 7 }, (_, i) => toISO(addDays(new Date(startISO + 'T00:00:00'), i)))
export const monthKey = (iso: string) => iso.slice(0, 7)
export function shiftMonth(key: string, n: number) {
  const [y, m] = key.split('-').map(Number); const d = new Date(y, m - 1 + n, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}
/** 6-row calendar grid (Mon first) for a YYYY-MM key; days outside the month are flagged. */
export function monthGrid(key: string) {
  const first = `${key}-01`; const start = weekStart(first)
  return Array.from({ length: 42 }, (_, i) => { const iso = toISO(addDays(new Date(start + 'T00:00:00'), i)); return { iso, inMonth: iso.startsWith(key) } })
}
export function monthLabel(key: string) { const [y, m] = key.split('-').map(Number); return new Date(y, m - 1, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) }

export interface PlanTask { dueDate?: string; horizon?: 'week' | 'month'; horizonKey?: string; status: string }
/** Does the task belong to the given week (Monday ISO)? Dated tasks by date, undated by their "this week" plan. */
export function inWeek(t: PlanTask, ws: string) {
  if (t.dueDate) return weekDays(ws).includes(t.dueDate)
  return t.horizon === 'week' && t.horizonKey === ws
}
export function inMonth(t: PlanTask, mk: string) {
  if (t.dueDate) return monthKey(t.dueDate) === mk
  return t.horizon === 'month' && t.horizonKey === mk
}
