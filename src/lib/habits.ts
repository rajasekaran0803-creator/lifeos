import { addDays, toISO } from './date'

/** Is the habit scheduled on this date? */
export const scheduledOn = (days: number[], iso: string) => days.includes(new Date(iso + 'T00:00:00').getDay())

/**
 * Current streak = consecutive scheduled days done, counting back from today.
 * A scheduled today that is not yet done does not break the streak (you still have time).
 */
export function currentStreak(days: number[], done: Set<string>, today: string): number {
  if (!days.length) return 0
  let d = new Date(today + 'T00:00:00'), n = 0, first = true
  for (let i = 0; i < 800; i++, d = addDays(d, -1)) {
    const iso = toISO(d)
    if (!scheduledOn(days, iso)) continue
    if (done.has(iso)) { n++; first = false; continue }
    if (first && iso === today) { first = false; continue }
    break
  }
  return n
}

export function longestStreak(days: number[], done: Set<string>): number {
  if (!done.size || !days.length) return 0
  const all = [...done].sort()
  let d = new Date(all[0] + 'T00:00:00'); const end = new Date(all[all.length - 1] + 'T00:00:00')
  let best = 0, run = 0
  for (; d <= end; d = addDays(d, 1)) {
    const iso = toISO(d)
    if (!scheduledOn(days, iso)) continue
    run = done.has(iso) ? run + 1 : 0
    best = Math.max(best, run)
  }
  return best
}

/** Share of scheduled days in the last `n` days (including today, and not before `since`) that were done. */
export function consistency(days: number[], done: Set<string>, today: string, n = 30, since?: string) {
  let sched = 0, hit = 0
  for (let i = 0; i < n; i++) {
    const iso = toISO(addDays(new Date(today + 'T00:00:00'), -i))
    if (since && iso < since) break // days before the habit existed are not "missed"
    if (!scheduledOn(days, iso)) continue
    sched++; if (done.has(iso)) hit++
  }
  return { sched, hit, pct: sched ? Math.round((hit / sched) * 100) : 0 }
}

/** First day the habit can be judged on: its creation date or its earliest check-in, whichever is earlier. */
export const habitSince = (createdAt: number, done: Set<string>) => { const c = toISO(new Date(createdAt)); const e = [...done].sort()[0]; return e && e < c ? e : c }
export const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`
