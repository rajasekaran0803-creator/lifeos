import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Task } from '../db'
import { TaskCard } from './TaskCard'
import { QuickAdd } from './QuickAdd'
import { Icon } from './Icon'
import { cn } from '../lib/cn'
import { addDays, friendlyDate, todayISO, toISO } from '../lib/date'
import { inMonth, inWeek, monthGrid, monthKey, monthLabel, shiftMonth, weekDays, weekStart } from '../lib/period'
import { findConflicts } from '../lib/schedule'
import { updateTask } from '../db/tasks'

const order = { urgent: 0, high: 1, medium: 2, low: 3, none: 4 } as const
const sortT = (a: Task, b: Task) => (a.dueDate ?? '').localeCompare(b.dueDate ?? '') || (a.startTime ?? '99').localeCompare(b.startTime ?? '99') || order[a.priority] - order[b.priority]
const live = () => db.tasks.filter((t) => !t.deletedAt).toArray()

function Nav({ label, onPrev, onNext, onToday }: { label: string; onPrev: () => void; onNext: () => void; onToday: () => void }) {
  const b = 'w-11 h-11 rounded-full bg-sf grid place-items-center'
  return (
    <div className="flex items-center gap-2">
      <button onClick={onPrev} aria-label="Previous" className={b}><span className="rotate-180"><Icon n="arrow" size={18} /></span></button>
      <h2 className="flex-1 text-center text-xl font-extrabold" aria-live="polite">{label}</h2>
      <button onClick={onNext} aria-label="Next" className={b}><Icon n="arrow" size={18} /></button>
      <button onClick={onToday} className="h-11 px-4 rounded-full btn-secondary font-extrabold text-sm">Today</button>
    </div>
  )
}
const Empty = ({ children }: { children: string }) => <p className="text-mu font-semibold py-4">{children}</p>
const Count = ({ ts }: { ts: Task[] }) => <span className="text-mu text-sm font-bold">{ts.filter((t) => t.status === 'done').length}/{ts.length} done</span>

export function DayView() {
  const tasks = useLiveQuery(live, [], []); const [day, setDay] = useState(todayISO())
  const today = todayISO(); const conflicts = useMemo(() => findConflicts(tasks), [tasks])
  const list = tasks.filter((t) => t.dueDate === day).sort(sortT)
  const overdue = day === today ? tasks.filter((t) => t.dueDate && t.dueDate < today && t.status !== 'done').sort(sortT) : []
  const shift = (n: number) => setDay(toISO(addDays(new Date(day + 'T00:00:00'), n)))
  return (
    <div className="flex flex-col gap-4">
      <Nav label={friendlyDate(day)} onPrev={() => shift(-1)} onNext={() => shift(1)} onToday={() => setDay(today)} />
      <QuickAdd defaults={{ dueDate: day, status: 'todo' }} hint={`New tasks go to ${friendlyDate(day)} unless you type another date.`} />
      {overdue.length > 0 && <section aria-label="Overdue" className="flex flex-col gap-3"><h3 className="font-extrabold text-danger dark:text-[#FCA5A5]">Overdue ({overdue.length})</h3>{overdue.map((t) => <TaskCard key={t.id} t={t} />)}</section>}
      <section aria-label={`Tasks for ${day}`} className="flex flex-col gap-3">
        <div className="flex items-center justify-between"><h3 className="font-extrabold">Planned</h3><Count ts={list} /></div>
        {list.map((t) => <TaskCard key={t.id} t={t} conflict={conflicts.has(t.id)} />)}
        {!list.length && <Empty>Nothing planned for this day.</Empty>}
      </section>
    </div>
  )
}

export function WeekView() {
  const tasks = useLiveQuery(live, [], []); const today = todayISO()
  const [ws, setWs] = useState(weekStart(today))
  const days = weekDays(ws); const conflicts = useMemo(() => findConflicts(tasks), [tasks])
  const undated = tasks.filter((t) => !t.dueDate && inWeek(t, ws)).sort(sortT)
  const all = tasks.filter((t) => inWeek(t, ws))
  const carried = ws === weekStart(today) ? tasks.filter((t) => t.status !== 'done' && ((t.dueDate && t.dueDate < ws) || (!t.dueDate && t.horizon === 'week' && t.horizonKey && t.horizonKey < ws))).sort(sortT) : []
  const label = `${new Date(days[0] + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} – ${new Date(days[6] + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`
  const shift = (n: number) => setWs(toISO(addDays(new Date(ws + 'T00:00:00'), n * 7)))
  return (
    <div className="flex flex-col gap-4">
      <Nav label={label} onPrev={() => shift(-1)} onNext={() => shift(1)} onToday={() => setWs(weekStart(today))} />
      <QuickAdd defaults={{ horizon: 'week', horizonKey: ws, status: 'todo' }} hint="Tasks without a date go into “This week”. Type a day like “friday” to put it on a day." />
      <p className="text-sm font-bold text-mu">{all.length ? <><Count ts={all} /></> : 'No tasks this week yet.'}</p>
      {carried.length > 0 && <section aria-label="Carried over" className="flex flex-col gap-3 rounded-[32px] bg-amber/40 p-4"><h3 className="font-extrabold">Carried over ({carried.length})</h3>
        {carried.map((t) => <div key={t.id} className="flex flex-col gap-2"><TaskCard t={t} /><button onClick={() => updateTask(t.id, t.dueDate ? { dueDate: today > ws ? today : ws } : { horizonKey: ws })} className="self-start h-10 px-4 rounded-full bg-[#232323] text-[#F2F2EE] text-xs font-extrabold">Move to this week</button></div>)}</section>}
      <section aria-label="This week, no day" className="rounded-[32px] bg-sf p-4 flex flex-col gap-3">
        <h3 className="font-extrabold">This week <span className="text-mu text-sm">(any day)</span></h3>
        {undated.map((t) => <TaskCard key={t.id} t={t} />)}{!undated.length && <Empty>Nothing without a day.</Empty>}
      </section>
      <div className="grid gap-4 lg:grid-cols-2 items-start">
        {days.map((d) => { const l = tasks.filter((t) => t.dueDate === d).sort(sortT); return (
          <section key={d} aria-label={friendlyDate(d)} className={cn('rounded-[32px] p-4 flex flex-col gap-3', d === today ? 'bg-lime/40' : 'bg-sf')}>
            <div className="flex items-center justify-between"><h3 className="font-extrabold">{new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' })}{d === today ? ' · today' : ''}</h3><Count ts={l} /></div>
            {l.map((t) => <TaskCard key={t.id} t={t} conflict={conflicts.has(t.id)} />)}{!l.length && <p className="text-mu text-sm font-semibold">Free</p>}
          </section>) })}
      </div>
    </div>
  )
}

export function MonthView() {
  const tasks = useLiveQuery(live, [], []); const today = todayISO()
  const [mk, setMk] = useState(monthKey(today)); const [sel, setSel] = useState<string>(today)
  const grid = monthGrid(mk)
  const byDay = useMemo(() => { const m = new Map<string, Task[]>(); for (const t of tasks) if (t.dueDate) m.set(t.dueDate, [...(m.get(t.dueDate) ?? []), t]); return m }, [tasks])
  const undated = tasks.filter((t) => !t.dueDate && inMonth(t, mk)).sort(sortT)
  const all = tasks.filter((t) => inMonth(t, mk))
  const selTasks = (byDay.get(sel) ?? []).sort(sortT)
  return (
    <div className="flex flex-col gap-4">
      <Nav label={monthLabel(mk)} onPrev={() => setMk(shiftMonth(mk, -1))} onNext={() => setMk(shiftMonth(mk, 1))} onToday={() => { setMk(monthKey(today)); setSel(today) }} />
      <QuickAdd defaults={{ horizon: 'month', horizonKey: mk, status: 'todo' }} hint="Tasks without a date go into “This month”. Type a date to put it on a day." />
      <p className="text-sm font-bold text-mu">{all.length ? <Count ts={all} /> : 'No tasks this month yet.'}</p>
      <div className="rounded-[32px] bg-sf p-3">
        <div className="grid grid-cols-7 text-center text-xs font-extrabold text-mu mb-1" aria-hidden="true">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d}>{d}</div>)}</div>
        <div className="grid grid-cols-7 gap-1" role="grid" aria-label={monthLabel(mk)}>
          {(grid.slice(35).some((g) => g.inMonth) ? grid : grid.slice(0, 35)).map(({ iso, inMonth: im }) => { const l = byDay.get(iso) ?? []; const open = l.filter((t) => t.status !== 'done').length; return (
            <button key={iso} role="gridcell" onClick={() => setSel(iso)} aria-label={`${friendlyDate(iso)}, ${l.length} task${l.length === 1 ? '' : 's'}`} aria-selected={sel === iso}
              className={cn('min-h-12 lg:min-h-20 rounded-2xl p-1.5 flex flex-col items-center lg:items-start gap-1 text-sm font-bold', sel === iso ? 'bg-lime text-[#1F1F1F]' : im ? 'bg-sf2' : 'opacity-40', iso === today && 'ring-2 ring-tx')}>
              <span>{Number(iso.slice(8))}</span>
              {l.length > 0 && <span className={cn('text-[11px] px-1.5 rounded-full', open ? 'bg-[#232323] text-[#F2F2EE]' : 'bg-black/10')}>{open ? `${open} open` : 'done'}</span>}
            </button>) })}
        </div>
      </div>
      <section aria-label={`Tasks for ${sel}`} className="flex flex-col gap-3">
        <div className="flex items-center justify-between"><h3 className="font-extrabold">{friendlyDate(sel)}</h3><Count ts={selTasks} /></div>
        {selTasks.map((t) => <TaskCard key={t.id} t={t} />)}{!selTasks.length && <Empty>Nothing on this day. Use the box above, or type a date.</Empty>}
      </section>
      <section aria-label="This month, no date" className="rounded-[32px] bg-sf p-4 flex flex-col gap-3">
        <h3 className="font-extrabold">This month <span className="text-mu text-sm">(no date yet)</span></h3>
        {undated.map((t) => <TaskCard key={t.id} t={t} />)}{!undated.length && <Empty>Nothing without a date.</Empty>}
      </section>
    </div>
  )
}
