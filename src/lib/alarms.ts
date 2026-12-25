import type { Alarm } from '../db'
import { toISO } from './date'

export const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const HOURLY_ID = 'hourly'
export const daysLabel = (days: number[]) => days.length === 0 || days.length === 7 ? 'Every day' : days.join() === '1,2,3,4,5' ? 'Weekdays' : days.map((d) => DAY_NAMES[d]).join(' ')
const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m }

export interface Due { key: string; id: string; title: string; hourly: boolean; hour?: number }
export interface HourlyCfg { enabled: boolean; start: number; end: number }
/**
 * What should ring right now. Custom alarms ring from their time up to 5 minutes late (the tab may have been asleep);
 * the hourly check-in rings in the first 10 minutes of an active hour. `fired` keys stop repeats.
 */
export function dueNow(alarms: Alarm[], hourly: HourlyCfg, fired: Set<string>, now = new Date()): Due[] {
  const date = toISO(now), cur = now.getHours() * 60 + now.getMinutes(), out: Due[] = []
  for (const a of alarms) {
    if (a.deletedAt || !a.enabled) continue
    if (a.days.length && !a.days.includes(now.getDay())) continue
    const at = toMin(a.time), key = `${a.id}:${date}:${a.time}`
    if (cur >= at && cur <= at + 5 && !fired.has(key)) out.push({ key, id: a.id, title: a.label, hourly: false })
  }
  const h = now.getHours(), hk = `hourly:${date}:${h}`
  if (hourly.enabled && h >= hourly.start && h <= hourly.end && now.getMinutes() <= 10 && !fired.has(hk)) out.push({ key: hk, id: HOURLY_ID, title: 'How are your thoughts right now?', hourly: true, hour: h })
  return out
}

/** Next time the given alarm rings, for the "rings in" hint. */
export function nextRing(a: Pick<Alarm, 'time' | 'days'>, now = new Date()): Date {
  const [h, m] = a.time.split(':').map(Number)
  for (let i = 0; i < 8; i++) {
    const d = new Date(now); d.setDate(d.getDate() + i); d.setHours(h, m, 0, 0)
    if (d.getTime() > now.getTime() && (!a.days.length || a.days.includes(d.getDay()))) return d
  }
  return now
}

let ctx: AudioContext | undefined
/** A short three-note chime. Browsers only allow sound after the person has touched the page once. */
export function beep() {
  try {
    ctx ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
    const t0 = ctx.currentTime
    ;[660, 880, 1100].forEach((f, i) => {
      const o = ctx!.createOscillator(), g = ctx!.createGain()
      o.frequency.value = f; o.connect(g); g.connect(ctx!.destination)
      g.gain.setValueAtTime(0.0001, t0 + i * 0.22); g.gain.exponentialRampToValueAtTime(0.25, t0 + i * 0.22 + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.22 + 0.2)
      o.start(t0 + i * 0.22); o.stop(t0 + i * 0.22 + 0.22)
    })
  } catch { /* no audio available */ }
}
