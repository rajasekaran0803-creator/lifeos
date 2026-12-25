import type { Project } from '../db'
/** Money for a project: fixed = amount, hourly = amount x hours. */
export function projectValue(p: Pick<Project, 'billing' | 'amount' | 'hours'>) {
  if (!p.billing || p.billing === 'none' || !p.amount) return 0
  return p.billing === 'hourly' ? p.amount * (p.hours ?? 0) : p.amount
}
export function earnings(ps: Pick<Project, 'billing' | 'amount' | 'hours' | 'payment' | 'paidAt'>[], month?: string) {
  let paid = 0, outstanding = 0, notInvoiced = 0
  for (const p of ps) {
    const v = projectValue(p); if (!v) continue
    if (p.payment === 'paid') { if (!month || (p.paidAt && new Date(p.paidAt).toISOString().slice(0, 7) === month)) paid += v }
    else if (p.payment === 'invoiced') outstanding += v
    else notInvoiced += v
  }
  return { paid, outstanding, notInvoiced }
}
export const money = (n: number, cur: string) => `${cur} ${n.toLocaleString('en-US', Number.isInteger(n) ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
