import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../db'
import { createTask, setStatus } from '../db/tasks'
import { nextDue } from './recur'
import { inMonth, inWeek, monthGrid, shiftMonth, weekStart } from './period'
import { goodStreak } from './good'
import { earnings, projectValue } from './freelance'
import { learnPct } from './learning'

describe('periods', () => {
  it('week starts Monday', () => { expect(weekStart('2026-12-25')).toBe('2026-12-21'); expect(weekStart('2026-12-21')).toBe('2026-12-21'); expect(weekStart('2026-12-27')).toBe('2026-12-21') })
  it('month grid has 42 days starting on a Monday and shifting works', () => {
    const g = monthGrid('2026-12'); expect(g).toHaveLength(42); expect(g[0].iso).toBe('2026-11-30'); expect(g.filter((x) => x.inMonth)).toHaveLength(31)
    expect(shiftMonth('2026-12', 1)).toBe('2027-01'); expect(shiftMonth('2026-01', -1)).toBe('2025-12')
  })
  it('places dated and undated tasks', () => {
    expect(inWeek({ dueDate: '2026-12-23', status: 'todo' }, '2026-12-21')).toBe(true)
    expect(inWeek({ dueDate: '2026-12-28', status: 'todo' }, '2026-12-21')).toBe(false)
    expect(inWeek({ horizon: 'week', horizonKey: '2026-12-21', status: 'todo' }, '2026-12-21')).toBe(true)
    expect(inMonth({ horizon: 'month', horizonKey: '2026-12', status: 'todo' }, '2026-12')).toBe(true)
    expect(inMonth({ dueDate: '2027-01-02', status: 'todo' }, '2026-12')).toBe(false)
  })
})

describe('recurrence', () => {
  it('steps daily/weekly/monthly and clamps month ends', () => {
    expect(nextDue('2026-12-25', 'daily', '2026-12-25')).toBe('2026-12-26')
    expect(nextDue('2026-12-25', 'weekly', '2026-12-25')).toBe('2027-01-01')
    expect(nextDue('2026-01-31', 'monthly', '2026-01-31')).toBe('2026-02-28')
  })
  it('skips dates in the past when finished late', () => { expect(nextDue('2026-12-01', 'weekly', '2026-12-25')).toBe('2026-12-29') })
  it('completing a repeating task creates exactly one next task', async () => {
    await db.tasks.clear()
    const t = await createTask({ title: 'Pay rent', dueDate: '2099-01-31', recurrence: 'monthly', status: 'todo' })
    await setStatus(t.id, 'done'); await setStatus(t.id, 'done')
    const all = await db.tasks.toArray(); expect(all).toHaveLength(2)
    expect(all.find((x) => x.id !== t.id)).toMatchObject({ title: 'Pay rent', dueDate: '2099-02-28', status: 'todo', recurrence: 'monthly' })
  })
})

describe('good things, learning, money', () => {
  it('streak counts back from today or yesterday', () => {
    expect(goodStreak(['2026-12-25', '2026-12-24', '2026-12-22'], '2026-12-25')).toBe(2)
    expect(goodStreak(['2026-12-24', '2026-12-23'], '2026-12-25')).toBe(2)
    expect(goodStreak([], '2026-12-25')).toBe(0)
  })
  it('learning percent', () => { expect(learnPct({ status: 'learning', done: 6, total: 20 })).toBe(30); expect(learnPct({ status: 'done' })).toBe(100); expect(learnPct({ status: 'want' })).toBe(0) })
  it('project value and earnings', () => {
    expect(projectValue({ billing: 'hourly', amount: 50, hours: 10 })).toBe(500); expect(projectValue({ billing: 'fixed', amount: 800 })).toBe(800); expect(projectValue({ billing: 'none', amount: 5 })).toBe(0)
    const paidAt = new Date('2026-12-10').getTime()
    const e = earnings([{ billing: 'fixed', amount: 800, payment: 'paid', paidAt }, { billing: 'fixed', amount: 200, payment: 'invoiced' }, { billing: 'hourly', amount: 10, hours: 3 }], '2026-12')
    expect(e).toEqual({ paid: 800, outstanding: 200, notInvoiced: 30 })
    expect(earnings([{ billing: 'fixed', amount: 800, payment: 'paid', paidAt }], '2026-11').paid).toBe(0)
  })
})

describe('quick add defaults', () => {
  it('uses the view default date only when the text has none', async () => {
    const { quickAdd } = await import('../db/tasks')
    const a = await quickAdd('Call mum', { dueDate: '2099-05-05', status: 'todo' })
    expect(a).toMatchObject({ dueDate: '2099-05-05', status: 'todo' })
    const b = await quickAdd('Call dad tomorrow', { dueDate: '2099-05-05' })
    expect(b?.dueDate).not.toBe('2099-05-05')
    const c = await quickAdd('Plan', { horizon: 'week', horizonKey: '2099-05-04', status: 'todo' })
    expect(c).toMatchObject({ horizon: 'week', horizonKey: '2099-05-04' }); expect(c?.dueDate).toBeUndefined()
  })
})
