import type { Expense, ExpenseCategory } from '../db'

export const CATS: { id: ExpenseCategory; label: string; tone: string }[] = [
  { id: 'food', label: 'Food & dining', tone: 'bg-lime text-[#1F1F1F]' }, { id: 'groceries', label: 'Groceries', tone: 'bg-lav text-[#1F1F1F]' },
  { id: 'transport', label: 'Transport', tone: 'bg-amber text-[#1F1F1F]' }, { id: 'bills', label: 'Bills', tone: 'bg-[#232323] text-[#F2F2EE]' },
  { id: 'shopping', label: 'Shopping', tone: 'bg-[#E3E3DD] text-[#1F1F1F]' }, { id: 'health', label: 'Health', tone: 'bg-lime text-[#1F1F1F]' },
  { id: 'fun', label: 'Fun', tone: 'bg-lav text-[#1F1F1F]' }, { id: 'education', label: 'Education', tone: 'bg-amber text-[#1F1F1F]' },
  { id: 'family', label: 'Family', tone: 'bg-[#E3E3DD] text-[#1F1F1F]' }, { id: 'other', label: 'Other', tone: 'bg-sf2 text-tx' }
]
export const catLabel = (c: string) => CATS.find((x) => x.id === c)?.label ?? c

/** Sum in whole cents so 0.1 + 0.2 is exactly 0.3. */
export const sumCents = (xs: number[]) => xs.reduce((n, x) => n + Math.round(x * 100), 0) / 100
export const inMonth = (e: Pick<Expense, 'date'>, mk: string) => e.date.startsWith(mk)

export function byCategory(es: Expense[]) {
  const m = new Map<string, number>()
  for (const e of es) m.set(e.category, Math.round(((m.get(e.category) ?? 0) + e.amount) * 100) / 100)
  const total = sumCents(es.map((e) => e.amount))
  return [...m.entries()].map(([category, amount]) => ({ category, amount, pct: total ? Math.round((amount / total) * 100) : 0 })).sort((a, b) => b.amount - a.amount)
}
export function byDay(es: Expense[]) {
  const m = new Map<string, Expense[]>()
  for (const e of es) m.set(e.date, [...(m.get(e.date) ?? []), e])
  return [...m.entries()].sort((a, b) => b[0].localeCompare(a[0])).map(([date, items]) => ({ date, items: items.sort((a, b) => b.createdAt - a.createdAt), total: sumCents(items.map((i) => i.amount)) }))
}
/** Budget status: percent used (can pass 100), money left, and a daily allowance for the rest of the month. */
export function budgetStatus(spent: number, budget: number, daysLeft: number) {
  if (!(budget > 0)) return null
  const left = Math.round((budget - spent) * 100) / 100
  return { pct: Math.round((spent / budget) * 100), left, over: left < 0, perDay: daysLeft > 0 && left > 0 ? Math.round((left / daysLeft) * 100) / 100 : 0 }
}
export const parseAmount = (v: string) => { const n = Number(v.replace(/,/g, '')); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null }
export function toCSV(es: Expense[]) {
  const q = (s: string) => `"${s.replace(/"/g, '""')}"`
  return ['Date,Category,Amount,Note', ...[...es].sort((a, b) => a.date.localeCompare(b.date)).map((e) => [e.date, catLabel(e.category), e.amount, q(e.note ?? '')].join(','))].join('\n')
}
