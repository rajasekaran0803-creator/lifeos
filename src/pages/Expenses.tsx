import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Expense, type ExpenseCategory } from '../db'
import { addExpense, deleteExpense, restoreExpense, setBudget, updateExpense } from '../db/more'
import { CATS, budgetStatus, byCategory, byDay, catLabel, inMonth, parseAmount, sumCents, toCSV } from '../lib/expenses'
import { friendlyDate, todayISO } from '../lib/date'
import { monthKey, monthLabel, shiftMonth } from '../lib/period'
import { money } from '../lib/freelance'
import { useUI } from '../store/ui'
import { useToast } from '../store/toast'
import { Icon } from '../components/Icon'
import { cn } from '../lib/cn'

const field = 'h-12 rounded-full bg-sf2 px-5 font-semibold w-full min-w-0'
const tone = (c: string) => CATS.find((x) => x.id === c)?.tone ?? 'bg-sf2 text-tx'

function Row({ e, cur }: { e: Expense; cur: string }) {
  const push = useToast((s) => s.push); const [open, setOpen] = useState(false)
  return (
    <li className="rounded-[24px] bg-sf2 p-3 [&_input]:bg-sf [&_select]:bg-sf flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <span className={cn('px-3 py-1 rounded-full text-xs font-extrabold shrink-0', tone(e.category))}>{catLabel(e.category)}</span>
        <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label={`Edit ${e.note || catLabel(e.category)}`} className="flex-1 text-left min-h-11 font-bold truncate">{e.note || <span className="text-mu">No note</span>}</button>
        <span className="font-extrabold whitespace-nowrap">{money(e.amount, cur)}</span>
        <button onClick={() => { deleteExpense(e.id); push('Expense deleted', () => restoreExpense(e.id)) }} aria-label={`Delete ${e.note || catLabel(e.category)}`} className="w-11 h-11 grid place-items-center rounded-full btn-icon text-[#B91C1C] dark:text-[#FCA5A5]"><Icon n="trash" size={16} /></button>
      </div>
      {open && (
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm font-bold">Amount ({cur})<input type="number" min={0} step="0.01" inputMode="decimal" defaultValue={e.amount} onBlur={(ev) => { const a = parseAmount(ev.target.value); if (a) updateExpense(e.id, { amount: a }); else ev.target.value = String(e.amount) }} className={field} /></label>
          <label className="flex flex-col gap-1 text-sm font-bold">Date<input type="date" value={e.date} onChange={(ev) => ev.target.value && updateExpense(e.id, { date: ev.target.value })} className={field} /></label>
          <label className="flex flex-col gap-1 text-sm font-bold">Category<select value={e.category} onChange={(ev) => updateExpense(e.id, { category: ev.target.value as ExpenseCategory })} className={field}>{CATS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
          <label className="flex flex-col gap-1 text-sm font-bold">Note<input defaultValue={e.note} onBlur={(ev) => updateExpense(e.id, { note: ev.target.value.trim() || undefined })} className={field} /></label>
        </div>)}
    </li>
  )
}

export function Expenses() {
  const all = useLiveQuery(() => db.expenses.filter((x) => !x.deletedAt).toArray(), [], [])
  const budgetRow = useLiveQuery(async () => (await db.budgets.toArray()).filter((b) => !b.deletedAt && b.category === 'all').sort((a, b) => b.updatedAt - a.updatedAt)[0], [])
  const cur = useUI((s) => s.currency)
  const today = todayISO(); const [mk, setMk] = useState(monthKey(today))
  const [amount, setAmount] = useState(''); const [note, setNote] = useState(''); const [cat, setCat] = useState<ExpenseCategory>('food'); const [date, setDate] = useState(today); const [err, setErr] = useState('')
  const [editBudget, setEditBudget] = useState(false)

  const month = all.filter((e) => inMonth(e, mk)); const total = sumCents(month.map((e) => e.amount))
  const todayTotal = sumCents(all.filter((e) => e.date === today).map((e) => e.amount))
  const cats = byCategory(month); const days = byDay(month)
  const isNow = mk === monthKey(today); const [y, m] = mk.split('-').map(Number)
  const dim = new Date(y, m, 0).getDate(); const elapsed = isNow ? Number(today.slice(8)) : dim
  const daysLeft = isNow ? dim - Number(today.slice(8)) + 1 : 0
  const bs = budgetStatus(total, budgetRow?.amount ?? 0, daysLeft)

  const add = async (e: React.FormEvent) => {
    e.preventDefault(); const a = parseAmount(amount)
    if (!a) return setErr('Enter an amount greater than zero.')
    setErr(''); await addExpense(a, cat, note, date); setAmount(''); setNote('')
    if (!inMonth({ date }, mk)) setMk(monthKey(date))
    document.getElementById('ea')?.focus()
  }
  const csv = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([toCSV(month)], { type: 'text/csv' })); a.download = `expenses-${mk}.csv`; a.click() }
  const nb = 'w-11 h-11 rounded-full bg-sf grid place-items-center'

  return (
    <div className="flex flex-col gap-5 max-w-3xl">
      <header><h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Expenses</h1><p className="text-mu font-semibold text-sm">{all.length ? `${money(todayTotal, cur)} spent today` : 'Track what you spend each day'}</p></header>

      <form onSubmit={add} className="rounded-[32px] bg-ink text-[#F2F2EE] p-4 flex flex-col gap-3">
        <div className="flex gap-2 flex-wrap">
          <label className="flex-1 min-w-32"><span className="sr-only">Amount in {cur}</span><input id="ea" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.,]/g, ''))} inputMode="decimal" placeholder={`Amount (${cur})`} autoComplete="off" className="h-14 w-full rounded-full bg-white/10 px-5 text-xl font-extrabold placeholder:text-[#A8A8A1] placeholder:text-base placeholder:font-semibold" /></label>
          <label className="flex-[2] min-w-40"><span className="sr-only">Note</span><input value={note} onChange={(e) => setNote(e.target.value)} placeholder="What was it for? (optional)" autoComplete="off" className="h-14 w-full rounded-full bg-white/10 px-5 font-semibold placeholder:text-[#A8A8A1]" /></label>
        </div>
        <div role="radiogroup" aria-label="Category" className="flex gap-2 flex-wrap">{CATS.map((c) => <button type="button" key={c.id} role="radio" aria-checked={cat === c.id} onClick={() => setCat(c.id)} className={cn('h-10 px-4 rounded-full text-xs font-extrabold', cat === c.id ? 'bg-lime text-[#1F1F1F]' : 'bg-white/10')}>{c.label}</button>)}</div>
        <div className="flex items-center gap-2 flex-wrap">
          <label className="flex items-center gap-2 text-sm font-bold">Date<input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className="h-11 rounded-full bg-white/10 px-4 font-semibold" /></label>
          <button className="ml-auto h-12 px-7 rounded-full btn-primary font-extrabold flex items-center gap-1.5"><Icon n="plus" size={16} sw={2.6} />Add expense</button>
        </div>
        {err && <p role="alert" className="text-sm font-bold text-amber px-2">{err}</p>}
      </form>

      <div className="flex items-center gap-2">
        <button onClick={() => setMk(shiftMonth(mk, -1))} aria-label="Previous month" className={nb}><span className="rotate-180"><Icon n="arrow" size={18} /></span></button>
        <h2 className="flex-1 text-center text-xl font-extrabold" aria-live="polite">{monthLabel(mk)}</h2>
        <button onClick={() => setMk(shiftMonth(mk, 1))} aria-label="Next month" className={nb}><Icon n="arrow" size={18} /></button>
        <button onClick={() => setMk(monthKey(today))} className="h-11 px-4 rounded-full btn-primary font-extrabold text-sm">This month</button>
      </div>

      <section aria-label="Summary" className="grid grid-cols-2 gap-3">
        <div className="rounded-[28px] bg-lime text-[#1F1F1F] p-5"><p className="text-sm font-extrabold">Spent</p><p className="text-3xl font-extrabold tracking-tight">{money(total, cur)}</p><p className="text-xs font-semibold opacity-80">{month.length} expense{month.length === 1 ? '' : 's'}</p></div>
        <div className="rounded-[28px] bg-lav text-[#1F1F1F] p-5"><p className="text-sm font-extrabold">Daily average</p><p className="text-3xl font-extrabold tracking-tight">{money(Math.round((total / elapsed) * 100) / 100, cur)}</p><p className="text-xs font-semibold opacity-80">over {elapsed} day{elapsed === 1 ? '' : 's'}</p></div>
      </section>

      <section aria-label="Monthly budget" className="rounded-[32px] bg-sf p-5 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3"><h2 className="font-extrabold text-lg">Monthly budget</h2>
          <button onClick={() => setEditBudget(!editBudget)} className="h-10 px-4 rounded-full bg-sf2 font-extrabold text-sm">{budgetRow ? 'Change' : 'Set budget'}</button></div>
        {editBudget && <form onSubmit={async (e) => { e.preventDefault(); const v = (new FormData(e.currentTarget).get('b') as string).trim(); const a = v === '' ? 0 : parseAmount(v); if (a === null) return; await setBudget(a); setEditBudget(false) }} className="flex gap-2">
          <label className="flex-1"><span className="sr-only">Budget in {cur}</span><input name="b" defaultValue={budgetRow?.amount ?? ''} inputMode="decimal" placeholder={`Amount in ${cur} (empty removes it)`} className={field} /></label>
          <button className="h-12 px-5 rounded-full bg-[#232323] text-[#F2F2EE] font-extrabold text-sm">Save</button></form>}
        {bs ? <>
          <div className="hat h-4 rounded-full bg-sf2 p-[3px]" role="progressbar" aria-valuenow={Math.min(bs.pct, 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Budget used"><div className={cn('h-[10px] rounded-full', bs.over ? 'bg-danger' : 'bg-[#232323]')} style={{ width: `${Math.min(bs.pct, 100)}%` }} /></div>
          <p className="text-sm font-bold">{bs.over ? `Over budget by ${money(-bs.left, cur)}` : `${money(bs.left, cur)} left of ${money(budgetRow!.amount, cur)}`} · {bs.pct}% used{bs.perDay ? ` · about ${money(bs.perDay, cur)} a day for the rest of the month` : ''}</p>
        </> : <p className="text-mu text-sm font-semibold">No budget set. Add one to see how much you have left each day.</p>}
      </section>

      {cats.length > 0 && <section aria-label="By category" className="rounded-[32px] bg-sf p-5 flex flex-col gap-3">
        <h2 className="font-extrabold text-lg">By category</h2>
        {cats.map((c) => <div key={c.category}><div className="flex justify-between text-sm font-extrabold"><span>{catLabel(c.category)}</span><span>{money(c.amount, cur)} · {c.pct}%</span></div>
          <div className="h-3 rounded-full bg-sf2 mt-1 overflow-hidden"><div className="h-full rounded-full bg-[#232323]" style={{ width: `${c.pct}%` }} /></div></div>)}
      </section>}

      <section aria-label="Expenses by day" className="flex flex-col gap-4">
        <div className="flex items-center justify-between"><h2 className="font-extrabold text-lg">Daily spending</h2>{month.length > 0 && <button onClick={csv} className="h-10 px-4 rounded-full bg-sf font-extrabold text-sm">Export CSV</button>}</div>
        {days.map((d) => (
          <div key={d.date} className="flex flex-col gap-2"><div className="flex justify-between px-1 font-extrabold"><span>{friendlyDate(d.date)}</span><span>{money(d.total, cur)}</span></div>
            <ul className="flex flex-col gap-2">{d.items.map((e) => <Row key={e.id} e={e} cur={cur} />)}</ul></div>))}
        {!days.length && <p className="text-mu font-semibold">No expenses in {monthLabel(mk)}. Add one above.</p>}
      </section>
    </div>
  )
}
