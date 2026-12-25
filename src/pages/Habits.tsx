import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import { createHabit, deleteHabit, restoreHabit, toggleCheckin, updateHabit } from '../db/habits'
import { consistency, currentStreak, habitSince, longestStreak, plural, scheduledOn } from '../lib/habits'
import { pad, todayISO } from '../lib/date'
import { useToast } from '../store/toast'
import { Icon } from '../components/Icon'
import { cn } from '../lib/cn'

const DAY = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
const DAY_NAME = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const ALL = [0, 1, 2, 3, 4, 5, 6]

export function useHabitData() {
  const habits = useLiveQuery(() => db.habits.filter((h) => !h.deletedAt).toArray(), [], [])
  const logs = useLiveQuery(() => db.habitLogs.filter((l) => !l.deletedAt).toArray(), [], [])
  const done = useMemo(() => {
    const m = new Map<string, Set<string>>()
    for (const l of logs) { if (!m.has(l.habitId)) m.set(l.habitId, new Set()); m.get(l.habitId)!.add(l.date) }
    return m
  }, [logs])
  return { habits, done }
}

export function Habits() {
  const { habits, done } = useHabitData()
  const push = useToast((s) => s.push)
  const today = todayISO()
  const [sel, setSel] = useState<string | null>(null)
  const [name, setName] = useState(''); const [days, setDays] = useState<number[]>(ALL)
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1) })
  const goals = useLiveQuery(() => db.goals.filter((g) => !g.deletedAt).toArray(), [], [])
  const active = habits.filter((h) => !h.pausedAt)
  const dueToday = active.filter((h) => scheduledOn(h.days, today))
  const doneToday = dueToday.filter((h) => done.get(h.id)?.has(today)).length
  const cur = habits.find((h) => h.id === (sel ?? habits[0]?.id))
  const curDone = cur ? done.get(cur.id) ?? new Set<string>() : new Set<string>()

  const add = async (e: React.FormEvent) => { e.preventDefault(); if (!name.trim() || !days.length) return; await createHabit(name, days); setName(''); setDays(ALL) }
  const grid = useMemo(() => {
    const first = month.getDay(), n = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
    return [...Array(first).fill(null), ...Array.from({ length: n }, (_, i) => `${month.getFullYear()}-${pad(month.getMonth() + 1)}-${pad(i + 1)}`)]
  }, [month])

  return (
    <div className="flex flex-col gap-5">
      <header>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Habits</h1>
        <p className="text-mu font-semibold text-sm">{dueToday.length ? `${doneToday} of ${dueToday.length} done today` : 'No habits scheduled today'}</p>
      </header>

      <form onSubmit={add} className="rounded-[32px] bg-ink text-[#F2F2EE] p-4 flex flex-col gap-3">
        <div className="flex items-center gap-2 bg-white/10 rounded-full pl-4 pr-1.5 h-14">
          <label htmlFor="hn" className="sr-only">New habit</label>
          <input id="hn" value={name} onChange={(e) => setName(e.target.value)} placeholder="New habit, e.g. Read 20 pages" className="flex-1 bg-transparent outline-none font-semibold placeholder:text-[#A8A8A1] min-w-0" autoComplete="off" />
          <button disabled={!name.trim() || !days.length} className="h-11 px-5 rounded-full btn-primary font-extrabold text-sm disabled:opacity-40 flex items-center gap-1.5"><Icon n="plus" size={16} sw={2.6} />Add</button>
        </div>
        <div role="group" aria-label="Repeat on" className="flex gap-1.5 items-center flex-wrap">
          <span className="text-xs font-bold text-[#C9C9C2] mr-1">Repeat on</span>
          {DAY.map((d, i) => (
            <button type="button" key={i} aria-pressed={days.includes(i)} aria-label={DAY_NAME[i]} onClick={() => setDays(days.includes(i) ? days.filter((x) => x !== i) : [...days, i])}
              className={cn('w-11 h-11 rounded-full font-extrabold text-sm', days.includes(i) ? 'bg-lav text-[#1F1F1F]' : 'bg-white/10')}>{d}</button>
          ))}
        </div>
      </form>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] items-start">
        <section aria-label="Today" className="rounded-[32px] bg-sf p-5 flex flex-col gap-2">
          <h2 className="text-xl font-extrabold mb-1">Today</h2>
          {!habits.length && <p className="text-mu font-semibold">No habits yet. Add one above.</p>}
          {habits.map((h) => {
            const d = done.get(h.id) ?? new Set<string>()
            const due = scheduledOn(h.days, today), isDone = d.has(today)
            const streak = currentStreak(h.days, d, today)
            return (
              <div key={h.id} className={cn('flex items-center gap-3 rounded-full pl-2 pr-4 h-16', isDone ? 'bg-lime text-[#1F1F1F]' : 'bg-sf2', cur?.id === h.id && 'ring-2 ring-tx')}>
                <button onClick={() => toggleCheckin(h.id, today)} aria-pressed={isDone} aria-label={`${isDone ? 'Undo' : 'Mark'} ${h.name} today`}
                  className={cn('w-12 h-12 rounded-full grid place-items-center border-2 border-current shrink-0', isDone && 'bg-[#1F1F1F] text-lime border-transparent')}>{isDone && <Icon n="check" size={20} sw={3} />}</button>
                <button onClick={() => setSel(h.id)} className="flex-1 text-left min-w-0 min-h-11">
                  <div className="font-extrabold truncate">{h.name}</div>
                  <div className="text-xs font-semibold opacity-70">{due ? 'Scheduled today' : 'Not scheduled today'}</div>
                </button>
                <span className="flex items-center gap-1 text-sm font-extrabold" aria-label={`${streak} day streak`}><Icon n="flame" size={16} />{streak}</span>
              </div>
            )
          })}
        </section>

        {cur && (
          <section aria-label={`${cur.name} details`} className="flex flex-col gap-5">
            <div className="rounded-[32px] bg-ink text-[#F2F2EE] p-6 flex flex-col gap-4">
              <div className="flex items-start gap-3">
                <div className="flex-1"><p className="text-xs font-bold text-[#C9C9C2]">Habit detail</p><h2 className="text-3xl font-extrabold tracking-tight">{cur.name}</h2></div>
                <button onClick={() => updateHabit(cur.id, { pausedAt: cur.pausedAt ? undefined : Date.now() })} className="h-11 px-4 rounded-full bg-white/10 font-extrabold text-sm">{cur.pausedAt ? 'Resume' : 'Pause'}</button>
                <button onClick={() => { deleteHabit(cur.id); push('Habit deleted', () => restoreHabit(cur.id)) }} aria-label={`Delete ${cur.name}`} className="w-11 h-11 rounded-full bg-white/10 grid place-items-center"><Icon n="trash" size={17} /></button>
              </div>
              <div className="grid grid-cols-3 gap-3 text-[#1F1F1F]">
                <Stat c="bg-lime" l="Current streak" v={plural(currentStreak(cur.days, curDone, today), 'day')} />
                <Stat c="bg-lav" l="Longest streak" v={plural(longestStreak(cur.days, curDone), 'day')} />
                <Stat c="bg-white/10 !text-[#F2F2EE]" l="Last 30 days" v={`${consistency(cur.days, curDone, today, 30, habitSince(cur.createdAt, curDone)).pct}%`} />
              </div>
              <label className="flex items-center gap-3 text-sm font-bold text-[#C9C9C2]">Linked goal
                <select value={cur.goalId ?? ''} onChange={(e) => updateHabit(cur.id, { goalId: e.target.value || undefined })} className="h-11 rounded-full bg-white/10 px-4 font-semibold text-[#F2F2EE] flex-1 min-w-0">
                  <option value="" className="text-black">None</option>{goals.map((g) => <option key={g.id} value={g.id} className="text-black">{g.title}</option>)}
                </select>
              </label>
              <p className="text-xs text-[#A8A8A1] font-semibold">Last 30 days = check-ins divided by scheduled days. Unscheduled days never break a streak.</p>
            </div>
            <div className="rounded-[32px] bg-sf p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-extrabold">{month.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</h3>
                <div className="flex gap-2">
                  <button onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} aria-label="Previous month" className="w-11 h-11 rounded-full bg-sf2 grid place-items-center rotate-180"><Icon n="arrow" size={16} /></button>
                  <button onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label="Next month" className="w-11 h-11 rounded-full bg-sf2 grid place-items-center"><Icon n="arrow" size={16} /></button>
                </div>
              </div>
              <div className="grid grid-cols-7 gap-y-1.5 text-center text-xs font-bold text-mu">{DAY.map((d, i) => <div key={i}>{d}</div>)}</div>
              <div className="grid grid-cols-7 gap-y-1.5 mt-1.5">
                {grid.map((iso, i) => {
                  if (!iso) return <div key={i} />
                  const isDone = curDone.has(iso), sched = scheduledOn(cur.days, iso) && iso >= habitSince(cur.createdAt, curDone), future = iso > today
                  return (
                    <button key={iso} disabled={future} onClick={() => toggleCheckin(cur.id, iso)} aria-pressed={isDone} aria-label={`${iso}${isDone ? ', done' : sched ? ', scheduled' : ''}`}
                      className={cn('mx-auto w-11 h-11 rounded-full text-sm font-extrabold grid place-items-center',
                        isDone ? 'bg-lime text-[#1F1F1F]' : sched && iso < today ? 'border-2 border-dashed border-mu text-mu' : 'text-mu', iso === today && 'ring-2 ring-tx', future && 'opacity-40')}>{Number(iso.slice(8))}</button>
                  )
                })}
              </div>
              <p className="text-xs text-mu font-semibold mt-3">Tap a day to add or remove a check-in. Dashed circles are missed scheduled days.</p>
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
const Stat = ({ c, l, v }: { c: string; l: string; v: string }) => <div className={cn('rounded-3xl p-3', c)}><div className="text-xs font-bold">{l}</div><div className="text-xl font-extrabold">{v}</div></div>
