import type { LearnItem } from '../db'
export function learnPct(i: Pick<LearnItem, 'status' | 'done' | 'total'>) {
  if (i.status === 'done') return 100
  if (!i.total) return 0
  return Math.max(0, Math.min(100, Math.round(((i.done ?? 0) / i.total) * 100)))
}
