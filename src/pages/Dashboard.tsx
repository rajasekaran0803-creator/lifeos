import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import { todayISO } from '../lib/date'
import { useUI } from '../store/ui'
import { QuickAdd } from '../components/QuickAdd'
import { Link } from 'react-router-dom'
import { useState } from 'react'
import { appendToToday } from '../db/modules'
import { addGood, saveThought } from '../db/more'
import { useNavigate } from 'react-router-dom'
import { hourLabel } from '../lib/thoughts'
import { useThoughtCfg } from '../store/thoughts'
import { useHabitData } from './Habits'
import { scheduledOn, currentStreak } from '../lib/habits'
import { toggleCheckin } from '../db/habits'
import { goalProgress, goalStatus } from '../lib/goals'
import { Icon } from '../components/Icon'
import { cn } from '../lib/cn'
import { TaskCard } from '../components/TaskCard'

const order = { urgent: 0, high: 1, medium: 2, low: 3, none: 4 } as const

export function Dashboard() {
  const name = useUI((s) => s.name)
  const tasks = useLiveQuery(() => db.tasks.filter((t) => !t.deletedAt).toArray(), [], [])
  const { habits, done: hdone } = useHabitData()
  const goals = useLiveQuery(() => db.goals.filter((g) => !g.deletedAt).toArray(), [], [])
  const [cap, setCap] = useState(''); const [capped, setCapped] = useState(false)
  const today = todayISO()
  const goodToday = useLiveQuery(() => db.goodThings.where('date').equals(todayISO()).filter((g) => !g.deletedAt).toArray(), [], [])
  const [gt, setGt] = useState('')
  const hToday = habits.filter((h) => !h.pausedAt && scheduledOn(h.days, today))
  const due = tasks.filter((t) => t.dueDate && t.dueDate <= today)
  const done = due.filter((t) => t.status === 'done').length
  const pct = due.length ? Math.round((done / due.length) * 100) : 0
  const top = tasks.filter((t) => t.status !== 'done' && t.dueDate && t.dueDate <= today).sort((a, b) => order[a.priority] - order[b.priority]).slice(0, 3)
  const h = new Date().getHours()
  const greet = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
  return (
    <div className="flex flex-col gap-6">
      <header>
        <p className="text-mu font-semibold text-sm">{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">{greet}{name.trim() ? `, ${name.trim()}` : ''}</h1>
      </header>
      <section aria-label="Progress" className="rounded-[32px] bg-lime text-[#1F1F1F] p-6">
        <p className="font-extrabold">Daily progress</p>
        <p className="text-5xl font-extrabold tracking-tight my-1">{pct}%</p>
        <div className="hat h-4 rounded-full bg-white/60 p-[3px]" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Daily progress">
          <div className="h-[10px] rounded-full bg-[#232323]" style={{ width: `${pct}%` }} />
        </div>
        <p className="text-xs font-semibold mt-2">{done} of {due.length} tasks due today or earlier are done.</p>
      </section>
      <QuickAdd />
      <section aria-label="Today’s top 3" className="flex flex-col gap-3">
        <h2 className="text-xl font-extrabold">Today’s top 3</h2>
        {top.map((t) => <TaskCard key={t.id} t={t} />)}
        {!top.length && <p className="text-mu font-semibold">Nothing due. Add a task with a date to plan your day.</p>}
      </section>
      <form aria-label="Journal quick capture" onSubmit={async (e) => { e.preventDefault(); if (!cap.trim()) return; await appendToToday(cap); setCap(''); setCapped(true); setTimeout(() => setCapped(false), 2500) }} className="rounded-[32px] bg-sf p-5 flex flex-col gap-2">
        <label htmlFor="qc" className="font-extrabold">Quick capture</label>
        <div className="flex gap-2"><input id="qc" value={cap} onChange={(e) => setCap(e.target.value)} placeholder="What’s on your mind? Saved to today’s journal" autoComplete="off" className="flex-1 min-w-0 h-12 rounded-full bg-sf2 px-5 font-semibold" />
          <button disabled={!cap.trim()} className="h-12 px-5 rounded-full bg-[#232323] text-[#F2F2EE] font-extrabold text-sm disabled:opacity-40">Save</button></div>
        <p className="text-xs font-bold text-mu min-h-4" aria-live="polite">{capped ? 'Added to today’s journal.' : ''}</p>
      </form>
      <CheckInCard />
      <form aria-label="Good thing today" onSubmit={async (e) => { e.preventDefault(); if (!gt.trim()) return; await addGood(gt); setGt('') }} className="rounded-[32px] bg-lav text-[#1F1F1F] p-5 flex flex-col gap-2">
        <label htmlFor="gtd" className="font-extrabold">Good thing today? <span className="font-bold opacity-70">{goodToday.length ? `${goodToday.length} so far` : ''}</span></label>
        <div className="flex gap-2"><input id="gtd" value={gt} onChange={(e) => setGt(e.target.value)} placeholder="Something good that happened" autoComplete="off" className="flex-1 min-w-0 h-12 rounded-full bg-white/60 px-5 font-semibold placeholder:text-[#4a4a47]" />
          <button disabled={!gt.trim()} className="h-12 px-5 rounded-full bg-[#232323] text-[#F2F2EE] font-extrabold text-sm disabled:opacity-40">Add</button></div>
        {goodToday.slice(-2).map((g) => <p key={g.id} className="text-sm font-bold flex gap-2"><Icon n="spark" size={16} />{g.text}</p>)}
        <Link to="/good" className="text-sm font-extrabold underline min-h-11 flex items-center">See all good things</Link>
      </form>
      <div className="grid gap-5 lg:grid-cols-2 items-start">
        <section aria-label="Habits today" className="rounded-[32px] bg-sf p-5 flex flex-col gap-2">
          <div className="flex items-center justify-between"><h2 className="text-xl font-extrabold">Habits today</h2><Link to="/habits" className="text-sm font-extrabold underline min-h-11 flex items-center">All habits</Link></div>
          {hToday.map((h) => { const d = hdone.get(h.id) ?? new Set<string>(); const on = d.has(today); return (
            <div key={h.id} className={cn('flex items-center gap-3 rounded-full pl-2 pr-4 h-14', on ? 'bg-lime text-[#1F1F1F]' : 'bg-sf2')}>
              <button onClick={() => toggleCheckin(h.id, today)} aria-pressed={on} aria-label={`${on ? 'Undo' : 'Mark'} ${h.name} today`} className={cn('w-11 h-11 rounded-full grid place-items-center border-2 border-current', on && 'bg-[#1F1F1F] text-lime border-transparent')}>{on && <Icon n="check" size={18} sw={3} />}</button>
              <span className="flex-1 font-extrabold truncate">{h.name}</span><span className="flex items-center gap-1 text-sm font-extrabold"><Icon n="flame" size={15} />{currentStreak(h.days, d, today)}</span>
            </div>) })}
          {!hToday.length && <p className="text-mu font-semibold">Nothing scheduled today.</p>}
        </section>
        <section aria-label="Goals" className="rounded-[32px] bg-sf p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between"><h2 className="text-xl font-extrabold">Goals</h2><Link to="/goals" className="text-sm font-extrabold underline min-h-11 flex items-center">All goals</Link></div>
          {goals.slice(0, 3).map((g) => { const p = goalProgress(g); return (
            <div key={g.id}><div className="flex justify-between font-extrabold text-sm"><span className="truncate">{g.title}</span><span>{p}% · {goalStatus(g) === 'behind' ? 'Behind' : goalStatus(g) === 'done' ? 'Done' : 'On track'}</span></div>
              <div className="hat h-3.5 rounded-full bg-sf2 p-[3px] mt-1"><div className="h-2 rounded-full bg-[#232323]" style={{ width: `${p}%` }} /></div></div>) })}
          {!goals.length && <p className="text-mu font-semibold">No goals yet.</p>}
        </section>
      </div>
    </div>
  )
}

function CheckInCard() {
  const nav = useNavigate(); const cfg = useThoughtCfg(); const h = new Date().getHours(); const today = todayISO()
  const cur = useLiveQuery(async () => (await db.thoughts.where('[date+hour]').equals([today, h]).toArray()).find((t) => !t.deletedAt), [today, h])
  const pick = async (tone: 'positive' | 'neutral' | 'negative') => { await saveThought(tone); if (tone === 'negative') nav('/thoughts') }
  const B = [['positive', 'Positive', 'bg-lime text-[#1F1F1F]'], ['neutral', 'Neutral', 'bg-sf2 text-tx'], ['negative', 'Negative', 'btn-danger']] as const
  return (
    <section aria-label="Thought check-in" className="rounded-[32px] bg-sf border border-bd p-5 flex flex-col gap-3">
      <div className="flex items-center justify-between"><h2 className="font-extrabold text-xl">{hourLabel(h)} check-in</h2><Link to="/thoughts" className="text-sm font-extrabold underline min-h-11 flex items-center">Thoughts</Link></div>
      <p className="font-bold">{cur ? `Logged as ${cur.tone}. Tap to change.` : 'What are you thinking right now?'}{(h < cfg.start || h > cfg.end) && <span className="text-mu"> (outside active hours)</span>}</p>
      <div className="grid grid-cols-3 gap-2">{B.map(([id, l, c]) => <button key={id} onClick={() => pick(id)} aria-pressed={cur?.tone === id} className={cn('h-12 rounded-full font-extrabold text-sm', c, cur?.tone === id && 'ring-4 ring-lav')}>{l}</button>)}</div>
    </section>
  )
}
