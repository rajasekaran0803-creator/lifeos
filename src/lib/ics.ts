import type { Alarm, Task } from '../db'

const p2 = (n: number) => String(n).padStart(2, '0')
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')
const BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']
const stamp = (d: Date) => `${d.getUTCFullYear()}${p2(d.getUTCMonth() + 1)}${p2(d.getUTCDate())}T${p2(d.getUTCHours())}${p2(d.getUTCMinutes())}${p2(d.getUTCSeconds())}Z`
const local = (iso: string, t: string) => `${iso.replace(/-/g, '')}T${t.replace(':', '')}00`
/** RFC 5545 line folding at 75 characters. */
const fold = (l: string) => { const o: string[] = []; let s = l; while (s.length > 75) { o.push(s.slice(0, 75)); s = ' ' + s.slice(75) } o.push(s); return o.join('\r\n') }

export interface IcsInput { today: string; hourly?: { enabled: boolean; start: number; end: number }; alarms: Alarm[]; tasks: Task[]; leadMin?: number; now?: Date }

/** Calendar file whose events carry an alert, so the phone's own calendar app rings (works with LifeOS closed). Times are floating: they follow the phone's time zone. */
export function buildIcs({ today, hourly, alarms, tasks, leadMin = 10, now = new Date() }: IcsInput): string {
  const L: string[] = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//LifeOS//Reminders//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:LifeOS reminders']
  const ev = (uid: string, start: string, end: string, summary: string, rrule?: string, alertMin = 0) => {
    L.push('BEGIN:VEVENT', `UID:${uid}@lifeos`, `DTSTAMP:${stamp(now)}`, `DTSTART:${start}`, `DTEND:${end}`, `SUMMARY:${esc(summary)}`)
    if (rrule) L.push(`RRULE:${rrule}`)
    L.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(summary)}`, `TRIGGER:${alertMin ? `-PT${alertMin}M` : 'PT0S'}`, 'END:VALARM', 'END:VEVENT')
  }
  const endOf = (t: string, plus = 5) => { const [h, m] = t.split(':').map(Number); const x = Math.min(h * 60 + m + plus, 23 * 60 + 59); return `${p2(Math.floor(x / 60))}:${p2(x % 60)}` }
  if (hourly?.enabled) for (let h = hourly.start; h <= hourly.end; h++) {
    const t = `${p2(h)}:00`; ev(`hourly-${h}`, local(today, t), local(today, endOf(t)), 'LifeOS: how are your thoughts right now?', 'FREQ=DAILY')
  }
  for (const a of alarms) {
    if (a.deletedAt || !a.enabled) continue
    const r = a.days.length && a.days.length < 7 ? `FREQ=WEEKLY;BYDAY=${a.days.map((d) => BYDAY[d]).join(',')}` : 'FREQ=DAILY'
    ev(`alarm-${a.id}`, local(today, a.time), local(today, endOf(a.time)), a.label, r)
  }
  let n = 0
  for (const t of tasks) {
    if (t.deletedAt || t.status === 'done' || !t.dueDate || !t.startTime || t.dueDate < today || n >= 200) continue
    n++; ev(`task-${t.id}`, local(t.dueDate, t.startTime), local(t.dueDate, endOf(t.startTime, t.durationMin || 30)), t.title, undefined, leadMin)
  }
  L.push('END:VCALENDAR')
  return L.map(fold).join('\r\n') + '\r\n'
}

export function downloadIcs(text: string, name = 'lifeos-reminders.ics') {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/calendar' })); a.download = name; a.click()
}
