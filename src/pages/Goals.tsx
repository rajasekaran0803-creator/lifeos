import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, newId, type Goal } from '../db'
import { createGoal, deleteGoal, restoreGoal, updateGoal } from '../db/habits'
import { goalProgress, goalStatus } from '../lib/goals'
import { friendlyDate } from '../lib/date'
import { useToast } from '../store/toast'
import { Icon } from '../components/Icon'
import { cn } from '../lib/cn'

const AREAS = ['Health', 'Career', 'Money', 'Learning', 'Personal']
const STATUS = { done: ['Done', 'bg-lime'], 'on-track': ['On track', 'bg-lime'], behind: ['Behind', 'bg-amber'], 'no-date': ['No date', 'bg-sf2'] } as const
const field = 'h-12 rounded-full bg-sf2 px-5 font-semibold w-full min-w-0'

export function Goals() {
  const goals = useLiveQuery(() => db.goals.filter((g) => !g.deletedAt).toArray(), [], [])
  const habits = useLiveQuery(() => db.habits.filter((h) => !h.deletedAt).toArray(), [], [])
  const push = useToast((s) => s.push)
  const [title, setTitle] = useState(''); const [area, setArea] = useState(AREAS[0]); const [due, setDue] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const add = async (e: React.FormEvent) => { e.preventDefault(); if (!title.trim()) return; const g = await createGoal({ title: title.trim(), area, dueDate: due || undefined }); setTitle(''); setDue(''); setOpen(g.id) }
  const sorted = [...goals].sort((a, b) => (a.dueDate ?? '9').localeCompare(b.dueDate ?? '9'))
  return (
    <div className="flex flex-col gap-5">
      <header><h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Goals</h1><p className="text-mu font-semibold text-sm">{goals.length} goals · progress comes from milestones, or from a number you update</p></header>
      <form onSubmit={add} className="rounded-[32px] bg-ink text-[#F2F2EE] p-4 grid gap-3 sm:grid-cols-[1fr_auto_auto_auto] items-center">
        <label className="sr-only" htmlFor="gt">Goal title</label>
        <input id="gt" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="New goal, e.g. Run a half marathon" className="h-12 rounded-full bg-white/10 px-5 font-semibold placeholder:text-[#A8A8A1] min-w-0" />
        <label className="sr-only" htmlFor="ga">Area</label>
        <select id="ga" value={area} onChange={(e) => setArea(e.target.value)} className="h-12 rounded-full bg-white/10 px-4 font-semibold">{AREAS.map((a) => <option key={a} className="text-black">{a}</option>)}</select>
        <label className="sr-only" htmlFor="gd">Due date</label>
        <input id="gd" type="date" value={due} onChange={(e) => setDue(e.target.value)} className="h-12 rounded-full bg-white/10 px-4 font-semibold" />
        <button disabled={!title.trim()} className="h-12 px-6 rounded-full btn-primary font-extrabold disabled:opacity-40 flex items-center gap-1.5 justify-center"><Icon n="plus" size={16} sw={2.6} />Add</button>
      </form>
      {!goals.length && <p className="text-mu font-semibold">No goals yet. Add one above, then break it into milestones.</p>}
      <div className="grid gap-4 lg:grid-cols-2 items-start">
        {sorted.map((g) => <GoalCard key={g.id} g={g} habitsLinked={habits.filter((h) => h.goalId === g.id).length} open={open === g.id} toggle={() => setOpen(open === g.id ? null : g.id)} onDelete={() => { deleteGoal(g.id); push('Goal deleted', () => restoreGoal(g.id)) }} />)}
      </div>
    </div>
  )
}

function GoalCard({ g, habitsLinked, open, toggle, onDelete }: { g: Goal; habitsLinked: number; open: boolean; toggle: () => void; onDelete: () => void }) {
  const p = goalProgress(g); const st = goalStatus(g); const [label, tone] = STATUS[st]
  const [ms, setMs] = useState('')
  const hasMs = g.milestones.length > 0
  return (
    <article className={cn('rounded-[32px] p-5 flex flex-col gap-3', open ? 'bg-lav text-[#1F1F1F]' : 'bg-sf')}>
      <button onClick={toggle} aria-expanded={open} className="text-left flex flex-col gap-2 min-h-11">
        <div className="flex items-start gap-2"><h2 className="flex-1 text-xl font-extrabold tracking-tight">{g.title}</h2><span className={cn('px-3 py-1 rounded-full text-xs font-extrabold text-[#1F1F1F]', tone)}>{label}</span></div>
        <p className="text-xs font-bold opacity-70">{g.area}{g.dueDate ? ` · due ${friendlyDate(g.dueDate)}` : ''}{habitsLinked ? ` · ${habitsLinked} linked habit${habitsLinked > 1 ? 's' : ''}` : ''}</p>
        <div className="flex items-center gap-3">
          <div className="hat flex-1 h-4 rounded-full bg-black/10 p-[3px]" role="progressbar" aria-valuenow={p} aria-valuemin={0} aria-valuemax={100} aria-label={`${g.title} progress`}><div className="h-[10px] rounded-full bg-[#232323]" style={{ width: `${p}%` }} /></div>
          <span className="font-extrabold text-sm w-10 text-right">{p}%</span>
        </div>
      </button>
      {open && (
        <div className="flex flex-col gap-3 pt-1">
          <label className="flex flex-col gap-1 text-sm font-bold">Why it matters
            <textarea defaultValue={g.why} onBlur={(e) => updateGoal(g.id, { why: e.target.value })} className="rounded-3xl bg-white/60 p-4 font-semibold min-h-20" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 text-sm font-bold">Due date<input type="date" defaultValue={g.dueDate} onChange={(e) => updateGoal(g.id, { dueDate: e.target.value || undefined })} className={cn(field, 'bg-white/60')} /></label>
            <label className="flex flex-col gap-1 text-sm font-bold">Area<select defaultValue={g.area} onChange={(e) => updateGoal(g.id, { area: e.target.value })} className={cn(field, 'bg-white/60')}>{AREAS.map((a) => <option key={a}>{a}</option>)}</select></label>
          </div>
          <div>
            <h3 className="font-extrabold mb-2">Milestones</h3>
            <ul className="flex flex-col gap-1.5">
              {g.milestones.map((m) => (
                <li key={m.id} className="flex items-center gap-2 bg-white/60 rounded-full pl-2 pr-2 min-h-12">
                  <button aria-pressed={m.done} aria-label={`${m.done ? 'Unmark' : 'Complete'} ${m.title}`} onClick={() => updateGoal(g.id, { milestones: g.milestones.map((x) => x.id === m.id ? { ...x, done: !x.done } : x), completedAt: undefined })}
                    className={cn('w-8 h-8 rounded-full border-2 border-current grid place-items-center shrink-0 relative before:absolute before:-inset-2 before:content-[""]', m.done && 'bg-[#232323] text-lime border-transparent')}>{m.done && <Icon n="check" size={14} sw={3} />}</button>
                  <span className={cn('flex-1 font-bold text-sm', m.done && 'line-through opacity-60')}>{m.title}</span>
                  <button aria-label={`Remove ${m.title}`} onClick={() => updateGoal(g.id, { milestones: g.milestones.filter((x) => x.id !== m.id) })} className="w-10 h-10 grid place-items-center rounded-full opacity-60"><Icon n="trash" size={15} /></button>
                </li>
              ))}
            </ul>
            <form onSubmit={(e) => { e.preventDefault(); if (!ms.trim()) return; updateGoal(g.id, { milestones: [...g.milestones, { id: newId(), title: ms.trim(), done: false }] }); setMs('') }} className="flex gap-2 mt-2">
              <label className="sr-only" htmlFor={`ms-${g.id}`}>New milestone</label>
              <input id={`ms-${g.id}`} value={ms} onChange={(e) => setMs(e.target.value)} placeholder="Add a milestone" className={cn(field, 'bg-white/60')} />
              <button className="h-12 px-5 rounded-full bg-[#232323] text-[#F2F2EE] font-extrabold text-sm">Add</button>
            </form>
          </div>
          {!hasMs && (
            <div className="grid grid-cols-3 gap-3">
              <label className="flex flex-col gap-1 text-sm font-bold">Current<input type="number" defaultValue={g.current} onChange={(e) => updateGoal(g.id, { current: Number(e.target.value) })} className={cn(field, 'bg-white/60')} /></label>
              <label className="flex flex-col gap-1 text-sm font-bold">Target<input type="number" defaultValue={g.target} onChange={(e) => updateGoal(g.id, { target: Number(e.target.value) || undefined })} className={cn(field, 'bg-white/60')} /></label>
              <label className="flex flex-col gap-1 text-sm font-bold">Unit<input defaultValue={g.unit} placeholder="km" onBlur={(e) => updateGoal(g.id, { unit: e.target.value })} className={cn(field, 'bg-white/60')} /></label>
            </div>
          )}
          <p className="text-xs font-semibold opacity-70">Status is "Behind" when progress is more than 15 points below the share of time used between creating the goal and its due date.</p>
          <button onClick={onDelete} className="h-11 rounded-full bg-[#232323] text-[#FCA5A5] font-extrabold text-sm">Delete goal</button>
        </div>
      )}
    </article>
  )
}
