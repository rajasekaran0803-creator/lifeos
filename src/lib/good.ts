import { addDays, toISO } from './date'

/** Consecutive days (ending today, or yesterday if today is still empty) that have at least one entry. */
export function goodStreak(dates: Iterable<string>, today: string) {
  const set = new Set(dates); let d = new Date(today + 'T00:00:00')
  if (!set.has(toISO(d))) d = addDays(d, -1)
  let n = 0
  while (set.has(toISO(d))) { n++; d = addDays(d, -1) }
  return n
}
