import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type GoodCategory } from '../db'
import { addGood, deleteGood, restoreGood } from '../db/more'
import { goodStreak } from '../lib/good'
import { addDays, friendlyDate, todayISO, toISO } from '../lib/date'
import { monthGrid, monthKey, monthLabel, shiftMonth } from '../lib/period'
import { useToast } from '../store/toast'
import { Icon } from '../components/Icon'
import { cn } from '../lib/cn'

export const GOOD_CATS: { id: GoodCategory; label: string; tone: string }[] = [
  { id: 'work', label: 'Work', tone: 'bg-lime text-[#1F1F1F]' }, { id: 'health', label: 'Health', tone: 'bg-lav text-[#1F1F1F]' },
  { id: 'money', label: 'Money', tone: 'bg-amber text-[#1F1F1F]' }, { id: 'family', label: 'Family', tone: 'bg-[#232323] text-[#F2F2EE]' },
  { id: 'luck', label: 'Luck', tone: 'bg-[#E3E3DD] text-[#1F1F1F]' }, { id: 'other', label: 'Other', tone: 'bg-sf2 text-tx' }
]
const tone = (c: GoodCategory) => GOOD_CATS.find((x) => x.id === c)!.tone

export function GoodThings() {
  const items = useLiveQuery(() => db.goodThings.filter((g) => !g.deletedAt).toArray(), [], [])
  const push = useToast((s) => s.push)
  const today = todayISO()
  const [text, setText] = useState(''); const [cat, setCat] = useState<GoodCategory>('other')
  const [day, setDay] = useState(today); const [mk, setMk] = useState(monthKey(today)); const [memory, setMemory] = useState<string | null>(null)
  const dates = useMemo(() => new Set(items.map((i) => i.date)), [items])
  const streak = goodStreak(dates, today)
  const thisMonth = items.filter((i) => i.date.startsWith(monthKey(today))).length
  const dayItems = items.filter((i) => i.date === day).sort((a, b) => b.createdAt - a.createdAt)
  const shift = (n: number) => setDay(toISO(addDays(new Date(day + 'T00:00:00'), n)))
  const add = async (e: React.FormEvent) => { e.preventDefault(); if (!text.trim()) return; await addGood(text, cat, day); setText('') }
  const mem = memory ? items.find((i) => i.id === memory) : undefined
  return (
    <div className="flex flex-col gap-5 max-w-3xl">
      <header><h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Good things</h1><p className="text-mu font-semibold text-sm">Good things are always happening to me</p></header>
      <section aria-label="Summary" className="grid grid-cols-3 gap-3">
        {[['Today', String(items.filter((i) => i.date === today).length)], ['Day streak', String(streak)], ['This month', String(thisMonth)]].map(([l, v]) => <div key={l} className="rounded-[28px] bg-lime text-[#1F1F1F] p-4"><p className="text-xs font-extrabold">{l}</p><p className="text-3xl font-extrabold">{v}</p></div>)}
      </section>
      <form onSubmit={add} className="rounded-[32px] bg-ink text-[#F2F2EE] p-4 flex flex-col gap-3">
        <p className="font-extrabold px-2">{day === today ? 'What good thing happened today?' : `Add a good thing for ${friendlyDate(day)}`}</p>
        <div className="flex items-center gap-2 bg-white/10 rounded-full pl-4 pr-1.5 h-14">
          <label htmlFor="gt" className="sr-only">Good thing</label>
          <input id="gt" value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Client paid early" autoComplete="off" className="flex-1 bg-transparent outline-none font-semibold placeholder:text-[#A8A8A1] min-w-0" />
          <button disabled={!text.trim()} className="h-11 px-5 rounded-full btn-primary font-extrabold text-sm disabled:opacity-40 flex items-center gap-1.5"><Icon n="plus" size={16} sw={2.6} />Add</button>
        </div>
        <div role="radiogroup" aria-label="Category" className="flex gap-2 flex-wrap">{GOOD_CATS.map((c) => <button type="button" key={c.id} role="radio" aria-checked={cat === c.id} onClick={() => setCat(c.id)} className={cn('h-10 px-4 rounded-full text-xs font-extrabold', cat === c.id ? 'bg-lav text-[#1F1F1F]' : 'bg-white/10')}>{c.label}</button>)}</div>
      </form>

      <section aria-label="Entries" className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <button onClick={() => shift(-1)} aria-label="Previous day" className="w-11 h-11 rounded-full bg-sf grid place-items-center"><span className="rotate-180"><Icon n="arrow" size={18} /></span></button>
          <h2 className="flex-1 text-center text-xl font-extrabold">{friendlyDate(day)}</h2>
          <button onClick={() => shift(1)} aria-label="Next day" className="w-11 h-11 rounded-full bg-sf grid place-items-center"><Icon n="arrow" size={18} /></button>
          <button onClick={() => setDay(today)} className="h-11 px-4 rounded-full bg-sf font-extrabold text-sm">Today</button>
        </div>
        <ul className="flex flex-col gap-2">
          {dayItems.map((g) => (
            <li key={g.id} className={cn('rounded-[28px] p-4 flex items-center gap-3', tone(g.category))}>
              <Icon n="spark" size={20} /><span className="flex-1 font-bold">{g.text}</span><span className="text-xs font-extrabold opacity-70">{GOOD_CATS.find((c) => c.id === g.category)!.label}</span>
              <button onClick={() => { deleteGood(g.id); push('Removed', () => restoreGood(g.id)) }} aria-label={`Delete ${g.text}`} className="w-11 h-11 grid place-items-center rounded-full btn-icon text-[#B91C1C] dark:text-[#FCA5A5]"><Icon n="trash" size={16} /></button>
            </li>))}
        </ul>
        {!dayItems.length && <p className="text-mu font-semibold">{day === today ? 'Nothing yet today. Even small things count.' : 'Nothing recorded for this day.'}</p>}
      </section>

      <section aria-label="Calendar" className="rounded-[32px] bg-sf p-4 flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <button onClick={() => setMk(shiftMonth(mk, -1))} aria-label="Previous month" className="w-11 h-11 rounded-full bg-sf2 grid place-items-center"><span className="rotate-180"><Icon n="arrow" size={18} /></span></button>
          <h2 className="flex-1 text-center font-extrabold">{monthLabel(mk)}</h2>
          <button onClick={() => setMk(shiftMonth(mk, 1))} aria-label="Next month" className="w-11 h-11 rounded-full bg-sf2 grid place-items-center"><Icon n="arrow" size={18} /></button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center">
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <div key={i} className="text-xs font-extrabold text-mu" aria-hidden="true">{d}</div>)}
          {monthGrid(mk).map(({ iso, inMonth }) => { const n = items.filter((i) => i.date === iso).length; return (
            <button key={iso} onClick={() => setDay(iso)} aria-label={`${friendlyDate(iso)}: ${n} good thing${n === 1 ? '' : 's'}`} className={cn('h-11 rounded-full text-sm font-bold', !inMonth && 'opacity-30', n ? 'bg-lime text-[#1F1F1F]' : 'bg-sf2', iso === day && 'ring-2 ring-tx')}>{Number(iso.slice(8))}</button>) })}
        </div>
      </section>

      <section aria-label="A good memory" className="rounded-[32px] bg-lav text-[#1F1F1F] p-5 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3"><h2 className="font-extrabold text-lg">Need a lift?</h2>
          <button disabled={!items.length} onClick={() => setMemory(items[Math.floor(Math.random() * items.length)].id)} className="h-11 px-5 rounded-full bg-[#232323] text-[#F2F2EE] font-extrabold text-sm disabled:opacity-40">Show a good memory</button></div>
        {mem ? <p className="text-lg font-bold" aria-live="polite">“{mem.text}” <span className="text-sm opacity-70">· {friendlyDate(mem.date)}</span></p> : <p className="text-sm font-semibold opacity-80" aria-live="polite">{items.length ? 'Tap the button to see one of your own good things.' : 'Add a few good things and they will show up here on harder days.'}</p>}
      </section>
    </div>
  )
}
