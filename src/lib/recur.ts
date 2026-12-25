import { addDays, toISO } from './date'
import type { Recurrence } from '../db'

function addMonths(iso: string, n: number) {
  const [y, m, d] = iso.split('-').map(Number)
  const last = new Date(y, m - 1 + n + 1, 0).getDate() // clamp 31st to month end
  const x = new Date(y, m - 1 + n, Math.min(d, last))
  return toISO(x)
}
const step = (iso: string, r: Recurrence) => r === 'daily' ? toISO(addDays(new Date(iso + 'T00:00:00'), 1)) : r === 'weekly' ? toISO(addDays(new Date(iso + 'T00:00:00'), 7)) : addMonths(iso, 1)

/** Next due date after `due`. If that is already in the past (task finished late), keeps stepping until it is today or later, so you do not get a pile of overdue copies. */
export function nextDue(due: string, r: Recurrence, today: string) {
  let n = step(due, r)
  for (let i = 0; n < today && i < 400; i++) n = step(n, r)
  return n
}
