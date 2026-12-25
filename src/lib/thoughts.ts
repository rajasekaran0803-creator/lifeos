import type { Thought, ThoughtTone } from '../db'
import { addDays, toISO } from './date'

export const hourLabel = (h: number) => `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? 'am' : 'pm'}`
export const slots = (start: number, end: number) => Array.from({ length: Math.max(0, end - start + 1) }, (_, i) => start + i)
export const inWindow = (hour: number, start: number, end: number) => hour >= start && hour <= end

export interface Slot { hour: number; tone: ThoughtTone | null; future: boolean }
/** One entry per active hour of the day; `future` hours have not started yet. */
export function timeline(thoughts: Thought[], date: string, start: number, end: number, now = new Date()): Slot[] {
  const today = toISO(now); const byHour = new Map(thoughts.filter((t) => t.date === date && !t.deletedAt).map((t) => [t.hour, t.tone]))
  return slots(start, end).map((hour) => ({ hour, tone: byHour.get(hour) ?? null, future: date > today || (date === today && hour > now.getHours()) }))
}

const STOP = new Set(['this', 'that', 'with', 'have', 'will', 'just', 'about', 'what', 'when', 'from', 'they', 'them', 'there', 'been', 'would', 'could', 'should', 'into', 'than', 'then', 'very', 'much', 'more', 'some', 'only', 'also', 'like', 'dont', "don't", 'cant', "can't", 'still', 'because', 'really', 'thinking', 'think', 'feel', 'feeling'])
export function topWord(notes: string[]) {
  const c = new Map<string, number>()
  for (const n of notes) for (const w of new Set(n.toLowerCase().match(/[a-z']{4,}/g) ?? [])) if (!STOP.has(w)) c.set(w, (c.get(w) ?? 0) + 1)
  let best: string | undefined, n = 1
  for (const [w, k] of [...c].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))) if (k > n) { best = w; n = k }
  return best
}

export interface ThoughtStats { total: number; positive: number; neutral: number; negative: number; positivePct: number; hardestHour?: number; topWord?: string }
export function stats(thoughts: Thought[], dates: string[]): ThoughtStats {
  const set = new Set(dates); const list = thoughts.filter((t) => !t.deletedAt && set.has(t.date))
  const n = (k: ThoughtTone) => list.filter((t) => t.tone === k).length
  const neg = list.filter((t) => t.tone === 'negative'); const byHour = new Map<number, number>()
  for (const t of neg) byHour.set(t.hour, (byHour.get(t.hour) ?? 0) + 1)
  const hard = [...byHour].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]
  return { total: list.length, positive: n('positive'), neutral: n('neutral'), negative: neg.length, positivePct: list.length ? Math.round((n('positive') / list.length) * 100) : 0,
    hardestHour: hard?.[0], topWord: topWord(neg.map((t) => t.note ?? '')) }
}

/** Seven ISO dates ending on `today`. */
export const lastDays = (today: string, n = 7) => Array.from({ length: n }, (_, i) => toISO(addDays(new Date(today + 'T00:00:00'), i - (n - 1))))
