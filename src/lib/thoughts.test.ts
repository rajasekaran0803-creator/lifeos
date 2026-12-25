import { describe, expect, it, beforeEach } from 'vitest'
import 'fake-indexeddb/auto'
import { db, type Alarm, type Task, type Thought } from '../db'
import { saveThought, addAlarm } from '../db/more'
import { stats, timeline, topWord, lastDays, slots } from './thoughts'
import { dueNow, daysLabel, nextRing } from './alarms'
import { buildIcs } from './ics'

const th = (date: string, hour: number, tone: Thought['tone'], note?: string): Thought => ({ id: `${date}${hour}`, date, hour, tone, note, createdAt: 1, updatedAt: 1, dirty: 0 })
const al = (p: Partial<Alarm>): Alarm => ({ id: 'a1', label: 'Workout', time: '06:30', days: [], enabled: true, createdAt: 1, updatedAt: 1, dirty: 0, ...p })

describe('thoughts', () => {
  beforeEach(async () => { await db.thoughts.clear(); await db.alarms.clear() })
  it('saving twice for the same hour replaces the check-in', async () => {
    await saveThought('negative', { date: '2026-12-25', hour: 10, note: 'deadline', reframe: 'one step' })
    await saveThought('positive', { date: '2026-12-25', hour: 10 })
    const rows = await db.thoughts.toArray()
    expect(rows).toHaveLength(1); expect(rows[0].tone).toBe('positive'); expect(rows[0].reframe).toBeUndefined(); expect(rows[0].dirty).toBe(1)
  })
  it('keeps the reframe only for negative thoughts', async () => {
    const t = await saveThought('negative', { date: '2026-12-25', hour: 9, reframe: ' I am on track ' })
    expect(t.reframe).toBe('I am on track')
  })
  it('builds a timeline over active hours', () => {
    const now = new Date('2026-12-25T11:30:00')
    const line = timeline([th('2026-12-25', 8, 'positive'), th('2026-12-25', 10, 'negative')], '2026-12-25', 8, 13, now)
    expect(line.map((s) => s.tone)).toEqual(['positive', null, 'negative', null, null, null])
    expect(line.map((s) => s.future)).toEqual([false, false, false, false, true, true])
    expect(slots(8, 21)).toHaveLength(14)
  })
  it('computes stats, hardest hour and repeated word', () => {
    const days = lastDays('2026-12-25'); expect(days).toHaveLength(7); expect(days[6]).toBe('2026-12-25')
    const s = stats([th('2026-12-25', 8, 'positive'), th('2026-12-24', 9, 'positive'), th('2026-12-24', 16, 'negative', 'deadlines again'), th('2026-12-25', 16, 'negative', 'so many deadlines'), th('2026-12-10', 12, 'neutral')], days)
    expect(s).toMatchObject({ total: 4, positive: 2, negative: 2, positivePct: 50, hardestHour: 16, topWord: 'deadlines' })
    expect(stats([], days)).toMatchObject({ total: 0, positivePct: 0 })
    expect(topWord(['one thing', 'another'])).toBeUndefined()
  })
})

describe('alarms', () => {
  const hourly = { enabled: true, start: 8, end: 21 }
  it('rings a custom alarm at its time, up to 5 minutes late, once', () => {
    const fired = new Set<string>(); const a = [al({})]
    expect(dueNow(a, { ...hourly, enabled: false }, fired, new Date('2026-12-25T06:29:00'))).toHaveLength(0)
    const d = dueNow(a, { ...hourly, enabled: false }, fired, new Date('2026-12-25T06:33:00')); expect(d).toHaveLength(1)
    fired.add(d[0].key); expect(dueNow(a, { ...hourly, enabled: false }, fired, new Date('2026-12-25T06:34:00'))).toHaveLength(0)
    expect(dueNow(a, { ...hourly, enabled: false }, new Set(), new Date('2026-12-25T06:36:00'))).toHaveLength(0)
  })
  it('respects repeat days, disabled and deleted', () => {
    const fri = new Date('2026-12-25T06:30:00') // Friday = 5
    expect(dueNow([al({ days: [1, 2] })], { ...hourly, enabled: false }, new Set(), fri)).toHaveLength(0)
    expect(dueNow([al({ days: [5] })], { ...hourly, enabled: false }, new Set(), fri)).toHaveLength(1)
    expect(dueNow([al({ enabled: false })], { ...hourly, enabled: false }, new Set(), fri)).toHaveLength(0)
    expect(dueNow([al({ deletedAt: 5 })], { ...hourly, enabled: false }, new Set(), fri)).toHaveLength(0)
  })
  it('rings the hourly check-in only inside active hours', () => {
    const f = new Set<string>()
    expect(dueNow([], hourly, f, new Date('2026-12-25T07:02:00'))).toHaveLength(0)
    const d = dueNow([], hourly, f, new Date('2026-12-25T15:02:00')); expect(d[0]).toMatchObject({ hourly: true, hour: 15 })
    expect(dueNow([], hourly, f, new Date('2026-12-25T15:30:00'))).toHaveLength(0)
    expect(dueNow([], hourly, f, new Date('2026-12-25T22:00:00'))).toHaveLength(0)
    expect(dueNow([], { ...hourly, enabled: false }, f, new Date('2026-12-25T15:02:00'))).toHaveLength(0)
  })
  it('labels days and finds the next ring', () => {
    expect(daysLabel([])).toBe('Every day'); expect(daysLabel([1, 2, 3, 4, 5])).toBe('Weekdays'); expect(daysLabel([1, 3])).toBe('Mon Wed')
    expect(nextRing({ time: '06:30', days: [1] }, new Date('2026-12-25T10:00:00')).toISOString().slice(0, 10)).toBe('2026-12-28')
  })
  it('stores alarms sorted days', async () => { const a = await addAlarm('', '07:00', [5, 1]); expect(a.days).toEqual([1, 5]); expect(a.label).toBe('Alarm') })
})

describe('calendar file', () => {
  const task = (p: Partial<Task>): Task => ({ id: 't1', title: 'Call, supplier; now', status: 'todo', priority: 'none', tags: [], createdAt: 1, updatedAt: 1, dirty: 0, dueDate: '2026-12-26', startTime: '10:00', durationMin: 45, ...p })
  const ics = buildIcs({ today: '2026-12-25', hourly: { enabled: true, start: 8, end: 10 }, alarms: [al({ days: [1, 3] }), al({ id: 'a2', enabled: false })], tasks: [task({}), task({ id: 't2', status: 'done' }), task({ id: 't3', dueDate: '2026-12-01' }), task({ id: 't4', startTime: undefined })], now: new Date('2026-12-25T00:00:00Z') })
  it('has valid structure with CRLF', () => {
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true); expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true)
    expect((ics.match(/BEGIN:VEVENT/g) ?? []).length).toBe((ics.match(/END:VEVENT/g) ?? []).length)
    expect((ics.match(/BEGIN:VALARM/g) ?? []).length).toBe((ics.match(/BEGIN:VEVENT/g) ?? []).length)
  })
  it('contains hourly, weekly alarm and timed task only', () => {
    expect((ics.match(/UID:hourly-/g) ?? []).length).toBe(3)
    expect(ics).toContain('RRULE:FREQ=WEEKLY;BYDAY=MO,WE'); expect(ics).toContain('DTSTART:20251225T063000'.replace('2025', '2026'))
    expect(ics).toContain('UID:task-t1@lifeos'); expect(ics).not.toContain('task-t2'); expect(ics).not.toContain('task-t3'); expect(ics).not.toContain('task-t4'); expect(ics).not.toContain('alarm-a2')
    expect(ics).toContain('SUMMARY:Call\\, supplier\\; now'); expect(ics).toContain('DTEND:20261226T104500'); expect(ics).toContain('TRIGGER:-PT10M')
  })
  it('folds long lines at 75 characters', () => {
    const long = buildIcs({ today: '2026-12-25', alarms: [al({ label: 'x'.repeat(200) })], tasks: [] })
    expect(long.split('\r\n').every((l) => l.length <= 75)).toBe(true)
  })
})
