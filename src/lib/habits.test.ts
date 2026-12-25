import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { consistency, currentStreak, longestStreak } from './habits'
import { goalProgress, goalStatus } from './goals'
import { db } from '../db'
import { createHabit, toggleCheckin } from '../db/habits'

const ALL = [0, 1, 2, 3, 4, 5, 6]
const set = (...d: string[]) => new Set(d)

describe('streaks', () => {
  it('counts consecutive days back from today', () => {
    expect(currentStreak(ALL, set('2026-12-23', '2026-12-24', '2026-12-25'), '2026-12-25')).toBe(3)
  })
  it('does not break when today is not done yet', () => {
    expect(currentStreak(ALL, set('2026-12-23', '2026-12-24'), '2026-12-25')).toBe(2)
  })
  it('breaks on a missed past day', () => {
    expect(currentStreak(ALL, set('2026-12-22', '2026-12-24', '2026-12-25'), '2026-12-25')).toBe(2)
  })
  it('skips unscheduled days (weekdays only; 25 Dec 2026 is Friday)', () => {
    const wk = [1, 2, 3, 4, 5]
    // Thu 24 and Fri 25 done, Wed 23 done, weekend not scheduled, Fri 18 missed? check Mon 21 & Tue 22 done too
    expect(currentStreak(wk, set('2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25'), '2026-12-25')).toBe(5)
    expect(currentStreak(wk, set('2026-12-18', '2026-12-21', '2026-12-22'), '2026-12-22')).toBe(3) // Fri 18 → Mon 21 across the weekend
  })
  it('longest streak and consistency', () => {
    expect(longestStreak(ALL, set('2026-12-01', '2026-12-02', '2026-12-03', '2026-12-10'))).toBe(3)
    expect(consistency(ALL, set('2026-12-25', '2026-12-24'), '2026-12-25', 4)).toEqual({ sched: 4, hit: 2, pct: 50 })
    expect(consistency(ALL, set('2026-12-25'), '2026-12-25', 30, '2026-12-24')).toEqual({ sched: 2, hit: 1, pct: 50 })
  })
})

describe('goals', () => {
  const base = { id: 'g', title: 'g', area: 'Health', createdAt: 0, updatedAt: 0, dirty: 0 as const, milestones: [] }
  it('progress from milestones, else from target', () => {
    expect(goalProgress({ milestones: [{ id: '1', title: 'a', done: true }, { id: '2', title: 'b', done: false }] })).toBe(50)
    expect(goalProgress({ milestones: [], target: 20, current: 5 })).toBe(25)
  })
  it('flags behind when progress lags the calendar', () => {
    const start = new Date('2026-01-01T00:00:00').getTime()
    const g = { ...base, createdAt: start, dueDate: '2026-12-31', target: 100, current: 10 }
    expect(goalStatus(g, new Date('2026-09-01').getTime())).toBe('behind')
    expect(goalStatus({ ...g, current: 70 }, new Date('2026-09-01').getTime())).toBe('on-track')
    expect(goalStatus({ ...g, current: 100 }, Date.now())).toBe('done')
  })
})

describe('check-ins', () => {
  beforeEach(async () => { await db.habits.clear(); await db.habitLogs.clear() })
  it('toggles on, off and on again without duplicating rows', async () => {
    const h = await createHabit('Read', ALL)
    await toggleCheckin(h.id, '2026-12-25'); await toggleCheckin(h.id, '2026-12-25'); await toggleCheckin(h.id, '2026-12-25')
    const rows = await db.habitLogs.toArray()
    expect(rows).toHaveLength(1); expect(rows[0].deletedAt).toBeUndefined()
  })
})
