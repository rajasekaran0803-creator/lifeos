import type { Priority } from '../db'
import { addDays, pad, toISO } from './date'

export interface Parsed {
  title: string
  dueDate?: string
  startTime?: string
  priority?: Priority
  tags: string[]
  durationMin?: number
}

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

/** Parses "Submit report tomorrow at 10am high priority #work 30m". Everything recognised is stripped from the title. */
export function parseQuickAdd(input: string, now = new Date()): Parsed {
  let s = ' ' + input.trim() + ' '
  const out: Parsed = { title: '', tags: [] }
  const take = (re: RegExp, fn: (m: RegExpMatchArray) => void) => {
    const m = s.match(re)
    if (m) { fn(m); s = s.replace(re, ' ') }
  }

  for (const m of input.matchAll(/(?:^|\s)#([\w-]+)/g)) out.tags.push(m[1].toLowerCase())
  s = s.replace(/(?:^|\s)#[\w-]+/g, ' ')

  take(/\s(?:priority\s+)?(urgent|high|medium|low)(?:\s+priority)?\s/i, (m) => { out.priority = m[1].toLowerCase() as Priority })
  take(/\s!(1|2|3|4)\s/, (m) => { out.priority = (['urgent', 'high', 'medium', 'low'] as Priority[])[Number(m[1]) - 1] })

  take(/\s(?:for\s+)?(\d{1,3})\s?(m|min|mins|minutes|h|hr|hrs|hours?)\s/i, (m) => {
    const n = Number(m[1]); out.durationMin = /^h/i.test(m[2]) ? n * 60 : n
  })

  take(/\s(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s?(am|pm)\s/i, (m) => {
    let h = Number(m[1]) % 12; if (/pm/i.test(m[3])) h += 12
    out.startTime = `${pad(h)}:${m[2] ?? '00'}`
  })
  if (!out.startTime) take(/\sat\s(\d{1,2}):(\d{2})\s/i, (m) => { out.startTime = `${pad(Number(m[1]))}:${m[2]}` })

  take(/\s(today|tonight)\s/i, () => { out.dueDate = toISO(now) })
  take(/\s(tomorrow|tmrw)\s/i, () => { out.dueDate = toISO(addDays(now, 1)) })
  take(/\sin\s(\d{1,2})\sdays?\s/i, (m) => { out.dueDate = toISO(addDays(now, Number(m[1]))) })
  take(/\snext\s(week)\s/i, () => { out.dueDate = toISO(addDays(now, 7)) })
  take(new RegExp(`\\s(?:on\\s|next\\s)?(${DAYS.join('|')})\\s`, 'i'), (m) => {
    const target = DAYS.indexOf(m[1].toLowerCase())
    let diff = (target - now.getDay() + 7) % 7
    if (diff === 0) diff = 7
    out.dueDate = toISO(addDays(now, diff))
  })
  take(new RegExp(`\\s(?:on\\s)?(\\d{1,2})\\s(${MONTHS.join('|')})[a-z]*\\s`, 'i'), (m) => {
    const mo = MONTHS.indexOf(m[2].toLowerCase().slice(0, 3))
    let y = now.getFullYear()
    const d = new Date(y, mo, Number(m[1]))
    if (toISO(d) < toISO(now)) y += 1
    out.dueDate = toISO(new Date(y, mo, Number(m[1])))
  })

  out.title = s.replace(/\s+/g, ' ').replace(/\b(at|on|by|for)\s*$/i, '').trim()
  return out
}
