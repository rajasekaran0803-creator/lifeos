import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import { createNote } from '../db/modules'
import { updateTask } from '../db/tasks'
import { weekReview } from '../lib/review'
import { weekDays, weekStart } from '../lib/period'
import { addDays, todayISO, toISO } from '../lib/date'
import { money } from '../lib/freelance'
import { useUI } from '../store/ui'
import { Icon } from '../components/Icon'

export function Review() {
  const today = todayISO(); const nav = useNavigate(); const cur = useUI((s) => s.currency)
  const [ws, setWs] = useState(weekStart(today))
  const tasks = useLiveQuery(() => db.tasks.filter((t) => !t.deletedAt).toArray(), [], [])
  const habits = useLiveQuery(() => db.habits.filter((h) => !h.deletedAt).toArray(), [], [])
  const logs = useLiveQuery(() => db.habitLogs.filter((l) => !l.deletedAt).toArray(), [], [])
  const good = useLiveQuery(() => db.goodThings.filter((g) => !g.deletedAt).toArray(), [], [])
  const journal = useLiveQuery(() => db.journal.filter((j) => !j.deletedAt).toArray(), [], [])
  const projects = useLiveQuery(() => db.projects.filter((p) => !p.deletedAt).toArray(), [], [])
  const workouts = useLiveQuery(() => db.workouts.filter((w) => !w.deletedAt).toArray(), [], [])
  const expenses = useLiveQuery(() => db.expenses.filter((w) => !w.deletedAt).toArray(), [], [])
  const thoughts = useLiveQuery(() => db.thoughts.filter((t) => !t.deletedAt).toArray(), [], [])
  const r = weekReview(ws, today, { tasks, habits, logs, good, journal, projects, workouts, expenses, thoughts })
  const days = weekDays(ws); const next = toISO(addDays(new Date(ws + 'T00:00:00'), 7))
  const fmt = (iso: string) => new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
  const unfinished = tasks.filter((t) => t.status !== 'done' && (t.dueDate ? days.includes(t.dueDate) : t.horizon === 'week' && t.horizonKey === ws))
  const shift = (n: number) => setWs(toISO(addDays(new Date(ws + 'T00:00:00'), n * 7)))
  const moveOn = () => Promise.all(unfinished.map((t) => updateTask(t.id, t.dueDate ? { dueDate: toISO(addDays(new Date(t.dueDate + 'T00:00:00'), 7)) } : { horizonKey: next })))
  const toNote = async () => {
    const body = `# Week ${fmt(days[0])} – ${fmt(days[6])}\n\n- Tasks: ${r.done} of ${r.planned} done\n- Habits: ${r.habitDone} of ${r.habitScheduled} check-ins\n- Workouts: ${r.workouts}${r.spent ? `\n- Spent: ${money(r.spent, cur)}` : ''}\n- Journal days: ${r.journalDays}${r.checkIns ? `\n- Thought check-ins: ${r.checkIns} (${r.positivePct}% positive)` : ''}${r.avgMood ? `\n- Average mood: ${r.avgMood}/5` : ''}\n\n## Good things\n${r.good.length ? r.good.map((g) => `- ${g.text}`).join('\n') : '- (none recorded)'}\n\n## Still open\n${unfinished.length ? unfinished.map((t) => `- [ ] ${t.title}`).join('\n') : '- All done'}\n`
    await createNote({ title: `Weekly review ${fmt(days[0])}`, body, folder: 'Reviews' }); nav('/notes')
  }
  const Stat = ({ l, v, s, c }: { l: string; v: string; s: string; c: string }) => <div className={`rounded-[28px] p-5 ${c}`}><p className="text-sm font-extrabold">{l}</p><p className="text-3xl sm:text-4xl font-extrabold tracking-tight">{v}</p><p className="text-xs font-semibold opacity-80">{s}</p></div>
  const b = 'w-11 h-11 rounded-full bg-sf grid place-items-center'
  return (
    <div className="flex flex-col gap-5 max-w-3xl">
      <header><h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Weekly review</h1><p className="text-mu font-semibold text-sm">Look back, then plan the next week</p></header>
      <div className="flex items-center gap-2">
        <button onClick={() => shift(-1)} aria-label="Previous week" className={b}><span className="rotate-180"><Icon n="arrow" size={18} /></span></button>
        <h2 className="flex-1 text-center text-xl font-extrabold" aria-live="polite">{fmt(days[0])} – {fmt(days[6])}</h2>
        <button onClick={() => shift(1)} aria-label="Next week" className={b}><Icon n="arrow" size={18} /></button>
        <button onClick={() => setWs(weekStart(today))} className="h-11 px-4 rounded-full btn-primary font-extrabold text-sm">This week</button>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Stat l="Tasks" v={r.planned ? `${r.done}/${r.planned}` : '0'} s={r.planned ? `${Math.round((r.done / r.planned) * 100)}% finished` : 'None planned'} c="bg-lime text-[#1F1F1F]" />
        <Stat l="Habits" v={r.habitScheduled ? `${r.habitDone}/${r.habitScheduled}` : '0'} s="check-ins vs scheduled" c="bg-lav text-[#1F1F1F]" />
        {r.checkIns > 0 && <Stat l="Positive thoughts" v={`${r.positivePct}%`} s={`${r.checkIns} check-ins`} c="bg-lav text-[#1F1F1F]" />}
        <Stat l="Good things" v={String(r.good.length)} s="recorded this week" c="bg-amber text-[#1F1F1F]" />
        <Stat l="Workouts" v={String(r.workouts)} s="sessions this week" c="bg-sf" />
        <Stat l="Journal" v={`${r.journalDays}/7`} s={r.avgMood ? `mood ${r.avgMood}/5 · energy ${r.avgEnergy ?? '–'}/5` : 'days written'} c="bg-[#232323] text-[#F2F2EE]" />
      </div>
      {r.spent > 0 && <p className="rounded-[28px] bg-sf p-4 font-extrabold">Spent this week: {money(r.spent, cur)}</p>}
      {r.paid > 0 && <p className="rounded-[28px] bg-sf p-4 font-extrabold">Paid this week: {money(r.paid, cur)}</p>}
      <section aria-label="Good things" className="rounded-[32px] bg-sf p-5 flex flex-col gap-2"><h2 className="font-extrabold text-lg">Good things this week</h2>
        {r.good.map((g) => <p key={g.id} className="flex gap-2 font-semibold"><Icon n="spark" size={18} />{g.text}</p>)}{!r.good.length && <p className="text-mu font-semibold">Nothing recorded.</p>}</section>
      <section aria-label="Still open" className="rounded-[32px] bg-sf p-5 flex flex-col gap-2"><h2 className="font-extrabold text-lg">Still open ({unfinished.length})</h2>
        {unfinished.map((t) => <p key={t.id} className="font-semibold">• {t.title}</p>)}{!unfinished.length && <p className="text-mu font-semibold">Everything planned is done.</p>}
        {unfinished.length > 0 && <button onClick={moveOn} className="self-start h-11 px-5 rounded-full bg-[#232323] text-[#F2F2EE] font-extrabold text-sm mt-1">Move all to next week</button>}</section>
      <button onClick={toNote} className="self-start h-12 px-6 rounded-full btn-primary font-extrabold">Save review as a note</button>
    </div>
  )
}
