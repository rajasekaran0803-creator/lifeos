import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db, type Expense } from '../db'
import { addExpense, setBudget, deleteExpense } from '../db/more'
import { budgetStatus, byCategory, byDay, parseAmount, sumCents, toCSV } from './expenses'

const e = (id: string, date: string, amount: number, category: Expense['category'], note?: string, createdAt = 0): Expense => ({ id, date, amount, category, note, createdAt, updatedAt: 0, dirty: 0 })
describe('expense maths', () => {
  it('sums without float noise', () => { expect(sumCents([0.1, 0.2])).toBe(0.3); expect(sumCents([19.99, 5.01, 0.005])).toBe(25.01) })
  it('parses amounts', () => { expect(parseAmount('1,250.50')).toBe(1250.5); expect(parseAmount('0')).toBeNull(); expect(parseAmount('abc')).toBeNull(); expect(parseAmount('-4')).toBeNull(); expect(parseAmount('12.345')).toBe(12.35) })
  const list = [e('1', '2026-12-24', 30, 'food'), e('2', '2026-12-25', 12.5, 'transport'), e('3', '2026-12-25', 20, 'food', 'lunch, with "friends"', 5)]
  it('groups by category with percentages, biggest first', () => {
    const c = byCategory(list); expect(c[0]).toEqual({ category: 'food', amount: 50, pct: 80 }); expect(c[1]).toEqual({ category: 'transport', amount: 12.5, pct: 20 })
  })
  it('groups by day newest first with totals', () => {
    const d = byDay(list); expect(d.map((x) => [x.date, x.total])).toEqual([['2026-12-25', 32.5], ['2026-12-24', 30]]); expect(d[0].items[0].id).toBe('3')
  })
  it('budget status', () => {
    expect(budgetStatus(200, 1000, 10)).toEqual({ pct: 20, left: 800, over: false, perDay: 80 })
    expect(budgetStatus(1200, 1000, 10)).toMatchObject({ pct: 120, left: -200, over: true, perDay: 0 }); expect(budgetStatus(5, 0, 3)).toBeNull()
  })
  it('csv escapes quotes', () => { expect(toCSV(list).split('\n')[3]).toBe('2026-12-25,Food & dining,20,"lunch, with ""friends"""') })
})
describe('expense storage', () => {
  beforeEach(async () => { await db.expenses.clear(); await db.budgets.clear() })
  it('adds, soft-deletes and keeps one budget row', async () => {
    const x = await addExpense(12.5, 'food', '  coffee ', '2026-12-25'); expect(x).toMatchObject({ note: 'coffee', dirty: 1 })
    await deleteExpense(x.id); expect((await db.expenses.get(x.id))?.deletedAt).toBeTruthy()
    await setBudget(1000); await setBudget(1500); const rows = await db.budgets.toArray(); expect(rows).toHaveLength(1); expect(rows[0].amount).toBe(1500)
    await setBudget(0); expect((await db.budgets.toArray())[0].deletedAt).toBeTruthy(); await setBudget(800); expect((await db.budgets.toArray()).filter((b) => !b.deletedAt)).toHaveLength(1)
  })
})
import { money } from './freelance'
describe('money format', () => { it('shows two decimals only when needed', () => { expect(money(1230.3, 'AED')).toBe('AED 1,230.30'); expect(money(1200, 'AED')).toBe('AED 1,200'); expect(money(0.1, 'AED')).toBe('AED 0.10') }) })
