import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type ExMode, type ExerciseEntry, type Workout, type WorkoutKind, type WorkoutPlan } from '../db'
import { addPlan, addWorkout, deletePlan, deleteWorkout, newExercise, restorePlan, restoreWorkout, startFromPlan, updatePlan, updateWorkout } from '../db/more'
import { KINDS, SUGGESTIONS, inWeekCount, kindLabel, personalBests, setText, totalReps, totalSets, unitOf } from '../lib/workout'
import { friendlyDate, todayISO } from '../lib/date'
import { weekStart } from '../lib/period'
import { useToast } from '../store/toast'
import { useTimer } from '../store/timer'
import { Icon } from '../components/Icon'
import { cn } from '../lib/cn'

const field = 'h-12 rounded-full bg-sf2 px-5 font-semibold w-full min-w-0'
const small = 'h-11 w-full min-w-0 rounded-full bg-sf px-3 text-center font-bold'
const MODES: [ExMode, string][] = [['reps', 'Bodyweight reps'], ['weighted', 'Reps + weight'], ['time', 'Time (hold)']]
const TONE: Record<WorkoutKind, string> = { calisthenics: 'bg-lime text-[#1F1F1F]', strength: 'bg-lav text-[#1F1F1F]', cardio: 'bg-amber text-[#1F1F1F]', mobility: 'bg-[#E3E3DD] text-[#1F1F1F]', other: 'bg-sf' }
const modeFor = (name: string): ExMode | undefined => SUGGESTIONS.find(([n]) => n.toLowerCase() === name.trim().toLowerCase())?.[1]

function Suggest() { return <datalist id="ex-list">{SUGGESTIONS.map(([n]) => <option key={n} value={n} />)}</datalist> }

/** One exercise with its sets. Numbers are saved when you leave a box. */
function ExerciseEditor({ e, onChange, onRemove }: { e: ExerciseEntry; onChange: (e: ExerciseEntry) => void; onRemove: () => void }) {
  const setSet = (i: number, p: Partial<ExerciseEntry['sets'][number]>) => onChange({ ...e, sets: e.sets.map((s, j) => (j === i ? { ...s, ...p } : s)) })
  const num = (v: string) => (v === '' ? undefined : Math.max(0, Number(v)) || 0)
  return (
    <div className="rounded-3xl bg-sf2 p-4 flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <h4 className="flex-1 font-extrabold text-lg">{e.name}</h4>
        <label className="sr-only" htmlFor={`m-${e.id}`}>Measured by</label>
        <select id={`m-${e.id}`} value={e.mode} onChange={(ev) => onChange({ ...e, mode: ev.target.value as ExMode })} className="h-11 rounded-full bg-sf px-3 text-sm font-bold">{MODES.map(([m, l]) => <option key={m} value={m}>{l}</option>)}</select>
        <button onClick={onRemove} aria-label={`Remove ${e.name}`} className="w-11 h-11 rounded-full grid place-items-center btn-icon text-[#B91C1C] dark:text-[#FCA5A5]"><Icon n="trash" size={16} /></button>
      </div>
      <div className="flex flex-col gap-2">
        {e.sets.map((s, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="w-14 text-xs font-extrabold text-mu">Set {i + 1}</span>
            {e.mode !== 'time' && <label className="flex-1 min-w-0"><span className="sr-only">Reps, set {i + 1}</span><input key={`r${s.reps}`} type="number" min={0} inputMode="numeric" placeholder="Reps" defaultValue={s.reps ?? ''} onBlur={(ev) => setSet(i, { reps: num(ev.target.value) })} className={small} /></label>}
            {e.mode === 'weighted' && <label className="flex-1 min-w-0"><span className="sr-only">Weight in kg, set {i + 1}</span><input key={`w${s.weight}`} type="number" min={0} step="any" inputMode="decimal" placeholder="kg" defaultValue={s.weight ?? ''} onBlur={(ev) => setSet(i, { weight: num(ev.target.value) })} className={small} /></label>}
            {e.mode === 'time' && <label className="flex-1 min-w-0"><span className="sr-only">Seconds, set {i + 1}</span><input key={`s${s.seconds}`} type="number" min={0} inputMode="numeric" placeholder="Seconds" defaultValue={s.seconds ?? ''} onBlur={(ev) => setSet(i, { seconds: num(ev.target.value) })} className={small} /></label>}
            <button onClick={() => onChange({ ...e, sets: e.sets.filter((_, j) => j !== i) })} disabled={e.sets.length < 2} aria-label={`Remove set ${i + 1}`} className="w-11 h-11 rounded-full grid place-items-center opacity-60 hover:opacity-100 disabled:opacity-20"><span className="rotate-45"><Icon n="plus" size={16} /></span></button>
          </div>))}
      </div>
      <button onClick={() => onChange({ ...e, sets: [...e.sets, { ...e.sets[e.sets.length - 1] }] })} className="self-start h-11 px-5 rounded-full bg-[#232323] text-[#F2F2EE] font-extrabold text-sm">+ Add set</button>
    </div>
  )
}

function AddExercise({ onAdd }: { onAdd: (name: string, mode: ExMode) => void }) {
  const [n, setN] = useState(''); const [m, setM] = useState<ExMode>('reps')
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (n.trim()) { onAdd(n, m); setN('') } }} className="flex gap-2 flex-wrap">
      <label className="flex-1 min-w-48"><span className="sr-only">Exercise name</span><input list="ex-list" value={n} onChange={(e) => { setN(e.target.value); const g = modeFor(e.target.value); if (g) setM(g) }} placeholder="Add an exercise (push-ups, plank…)" autoComplete="off" className={field} /></label>
      <label><span className="sr-only">Measured by</span><select value={m} onChange={(e) => setM(e.target.value as ExMode)} className="h-12 rounded-full bg-sf2 px-4 font-bold">{MODES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
      <button disabled={!n.trim()} className="h-12 px-6 rounded-full btn-primary font-extrabold disabled:opacity-40">Add</button>
    </form>
  )
}

function SessionCard({ w, open, onToggle }: { w: Workout; open: boolean; onToggle: () => void }) {
  const push = useToast((s) => s.push)
  const setEx = (exercises: ExerciseEntry[]) => updateWorkout(w.id, { exercises })
  return (
    <li className={cn('rounded-[28px] p-4 flex flex-col gap-3', TONE[w.kind])}>
      <div className="flex items-start gap-3">
        <span className="w-11 h-11 rounded-full bg-[#232323] text-lime grid place-items-center shrink-0"><Icon n="dumbbell" size={20} /></span>
        <button onClick={onToggle} aria-expanded={open} className="flex-1 text-left min-h-11"><div className="font-extrabold text-lg leading-snug">{w.title || kindLabel(w.kind)}</div>
          <div className="text-xs font-bold opacity-75">{friendlyDate(w.date)} · {kindLabel(w.kind)} · {w.exercises.length} exercise{w.exercises.length === 1 ? '' : 's'} · {totalSets(w)} sets{totalReps(w) ? ` · ${totalReps(w)} reps` : ''}{w.durationMin ? ` · ${w.durationMin} min` : ''}</div></button>
        <button onClick={() => useTimer.getState().start({ mode: 'rest', ms: 90000, label: w.title || kindLabel(w.kind) })} aria-label="Start 90 second rest timer" className="h-11 px-4 rounded-full btn-secondary font-extrabold text-sm flex items-center gap-1.5 shrink-0"><Icon n="timer" size={16} />Rest</button>
        <button onClick={() => { deleteWorkout(w.id); push('Workout deleted', () => restoreWorkout(w.id)) }} aria-label={`Delete ${w.title || kindLabel(w.kind)}`} className="w-11 h-11 grid place-items-center rounded-full btn-icon text-[#B91C1C] dark:text-[#FCA5A5]"><Icon n="trash" size={16} /></button>
      </div>
      {!open && w.exercises.length > 0 && <p className="pl-14 text-sm font-bold opacity-80">{w.exercises.map((e) => `${e.name} ${e.sets.filter((s) => (e.mode === 'time' ? s.seconds : s.reps)).map((s) => setText(e.mode, s)).join(', ')}`.trim()).join(' · ')}</p>}
      {open && (
        <div className="flex flex-col gap-3 text-tx">
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="flex flex-col gap-1 text-sm font-bold sm:col-span-2 text-[#1F1F1F]">Title<input defaultValue={w.title} onBlur={(e) => updateWorkout(w.id, { title: e.target.value.trim() })} placeholder="Push day, Morning skills…" className={field} /></label>
            <label className="flex flex-col gap-1 text-sm font-bold text-[#1F1F1F]">Minutes<input type="number" min={0} defaultValue={w.durationMin ?? ''} onBlur={(e) => updateWorkout(w.id, { durationMin: Number(e.target.value) || undefined })} className={field} /></label>
            <label className="flex flex-col gap-1 text-sm font-bold text-[#1F1F1F]">Date<input type="date" value={w.date} onChange={(e) => e.target.value && updateWorkout(w.id, { date: e.target.value })} className={field} /></label>
            <label className="flex flex-col gap-1 text-sm font-bold text-[#1F1F1F]">Type<select value={w.kind} onChange={(e) => updateWorkout(w.id, { kind: e.target.value as WorkoutKind })} className={field}>{KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
          </div>
          {w.exercises.map((e, i) => <ExerciseEditor key={e.id} e={e} onChange={(x) => setEx(w.exercises.map((y, j) => (j === i ? x : y)))} onRemove={() => setEx(w.exercises.filter((_, j) => j !== i))} />)}
          <AddExercise onAdd={(n, m) => setEx([...w.exercises, newExercise(n, m)])} />
          <label className="flex flex-col gap-1 text-sm font-bold text-[#1F1F1F]">Notes<textarea defaultValue={w.notes} onBlur={(e) => updateWorkout(w.id, { notes: e.target.value })} placeholder="How did it feel?" className="rounded-3xl bg-sf2 text-tx p-4 font-semibold min-h-20" /></label>
        </div>)}
    </li>
  )
}

function PlanCard({ p }: { p: WorkoutPlan }) {
  const push = useToast((s) => s.push); const [open, setOpen] = useState(false); const [started, setStarted] = useState(false)
  return (
    <li className="rounded-[28px] bg-sf p-4 flex flex-col gap-3">
      <div className="flex items-start gap-3">
        <span className={cn('w-11 h-11 rounded-full grid place-items-center shrink-0', TONE[p.kind])}><Icon n="dumbbell" size={18} /></span>
        <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex-1 text-left min-h-11"><div className="font-extrabold text-lg">{p.name}</div><div className="text-xs font-bold text-mu">{kindLabel(p.kind)} · {p.exercises.map((e) => `${e.name} ×${e.sets}`).join(', ') || 'No exercises yet'}</div></button>
        <button onClick={() => { deletePlan(p.id); push(`${p.name} deleted`, () => restorePlan(p.id)) }} aria-label={`Delete ${p.name}`} className="w-11 h-11 grid place-items-center rounded-full btn-icon text-[#B91C1C] dark:text-[#FCA5A5]"><Icon n="trash" size={16} /></button>
      </div>
      <div className="pl-14"><button disabled={!p.exercises.length} onClick={async () => { await startFromPlan(p); setStarted(true) }} className="h-11 px-5 rounded-full bg-[#232323] text-[#F2F2EE] font-extrabold text-sm disabled:opacity-40">Start this workout</button>
        {started && <span className="ml-3 text-sm font-bold" aria-live="polite">Added to your log.</span>}</div>
      {open && (
        <div className="pl-14 flex flex-col gap-2">
          {p.exercises.map((e, i) => (
            <div key={e.id} className="flex items-center gap-2 bg-sf2 rounded-full pl-4 pr-1 min-h-12"><span className="flex-1 font-bold">{e.name} <span className="text-mu text-xs">({MODES.find((m) => m[0] === e.mode)![1]})</span></span>
              <label className="flex items-center gap-1 text-xs font-bold">Sets<input type="number" min={1} max={20} defaultValue={e.sets} onBlur={(ev) => updatePlan(p.id, { exercises: p.exercises.map((x, j) => (j === i ? { ...x, sets: Math.max(1, Number(ev.target.value) || 1) } : x)) })} className="h-9 w-14 rounded-full bg-sf text-center font-bold" /></label>
              <button onClick={() => updatePlan(p.id, { exercises: p.exercises.filter((_, j) => j !== i) })} aria-label={`Remove ${e.name} from plan`} className="w-11 h-11 rounded-full grid place-items-center opacity-60"><Icon n="trash" size={15} /></button></div>))}
          <AddExercise onAdd={(n, m) => updatePlan(p.id, { exercises: [...p.exercises, { id: crypto.randomUUID(), name: n.trim(), mode: m, sets: 3 }] })} />
        </div>)}
    </li>
  )
}

export function Workouts() {
  const ws = useLiveQuery(() => db.workouts.filter((w) => !w.deletedAt).toArray(), [], [])
  const plans = useLiveQuery(() => db.workoutPlans.filter((p) => !p.deletedAt).toArray(), [], [])
  const [tab, setTab] = useState<'log' | 'plans' | 'progress'>('log'); const [kind, setKind] = useState<WorkoutKind>('calisthenics'); const [open, setOpen] = useState<string | null>(null)
  const [pn, setPn] = useState(''); const [pk, setPk] = useState<WorkoutKind>('calisthenics'); const [filter, setFilter] = useState<WorkoutKind | 'all'>('all')
  const sessions = ws.filter((w) => filter === 'all' || w.kind === filter).sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)
  const prs = personalBests(ws)
  const wk = inWeekCount(ws, weekStart(todayISO()))
  const start = async () => { const w = await addWorkout(kind); setTab('log'); setOpen(w.id) }
  const addP = async (e: React.FormEvent) => { e.preventDefault(); if (pn.trim()) { await addPlan(pn, pk); setPn('') } }
  return (
    <div className="flex flex-col gap-5 max-w-3xl">
      <Suggest />
      <header><h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Workouts</h1><p className="text-mu font-semibold text-sm">{ws.length ? `${wk} this week · ${ws.length} total` : 'Log gym, calisthenics, cardio and more'}</p></header>
      <section aria-label="Start a workout" className="rounded-[32px] bg-ink text-[#F2F2EE] p-4 flex flex-col gap-3">
        <p className="font-extrabold px-2">Start a workout</p>
        <div role="radiogroup" aria-label="Workout type" className="flex gap-2 flex-wrap">{KINDS.map(([k, l]) => <button key={k} role="radio" aria-checked={kind === k} onClick={() => setKind(k)} className={cn('h-11 px-4 rounded-full text-sm font-extrabold', kind === k ? 'bg-lime text-[#1F1F1F]' : 'bg-white/10')}>{l}</button>)}</div>
        <button onClick={start} className="self-start h-12 px-6 rounded-full btn-primary font-extrabold flex items-center gap-2"><Icon n="plus" size={16} sw={2.6} />New {kindLabel(kind).toLowerCase()} session</button>
      </section>
      <div role="tablist" aria-label="Workouts" className="flex gap-2">
        {([['log', 'Log'], ['plans', 'Plans'], ['progress', 'Progress']] as const).map(([id, l]) => <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={cn('h-11 px-5 rounded-full font-bold text-sm', tab === id ? 'bg-lime text-[#1F1F1F]' : 'bg-sf')}>{l}</button>)}
      </div>

      {tab === 'log' && <>
        <div role="radiogroup" aria-label="Filter" className="flex gap-2 flex-wrap">{(['all', ...KINDS.map((k) => k[0])] as const).map((k) => <button key={k} role="radio" aria-checked={filter === k} onClick={() => setFilter(k)} className={cn('h-10 px-4 rounded-full text-xs font-extrabold', filter === k ? 'bg-[#232323] text-[#F2F2EE]' : 'bg-sf')}>{k === 'all' ? 'All' : kindLabel(k)}</button>)}</div>
        <ul className="flex flex-col gap-3">{sessions.map((w) => <SessionCard key={w.id} w={w} open={open === w.id} onToggle={() => setOpen(open === w.id ? null : w.id)} />)}</ul>
        {!sessions.length && <p className="text-mu font-semibold">No workouts yet. Pick a type above and start one, or start from a plan.</p>}
      </>}

      {tab === 'plans' && <>
        <form onSubmit={addP} className="rounded-[32px] bg-sf p-4 flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-sm font-bold">New plan<input value={pn} onChange={(e) => setPn(e.target.value)} placeholder="e.g. Push day, Skills practice" className={field} /></label>
          <div className="flex gap-2 flex-wrap items-center"><label><span className="sr-only">Plan type</span><select value={pk} onChange={(e) => setPk(e.target.value as WorkoutKind)} className="h-12 rounded-full bg-sf2 px-4 font-bold">{KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
            <button disabled={!pn.trim()} className="h-12 px-6 rounded-full bg-[#232323] text-[#F2F2EE] font-extrabold disabled:opacity-40">Create plan</button></div>
        </form>
        <ul className="flex flex-col gap-3">{plans.map((p) => <PlanCard key={p.id} p={p} />)}</ul>
        {!plans.length && <p className="text-mu font-semibold">Plans are reusable routines. Create one, add exercises, then start it any day.</p>}
      </>}

      {tab === 'progress' && <>
        <ul className="flex flex-col gap-3">
          {prs.map((p) => (
            <li key={p.name} className="rounded-[28px] bg-sf p-4 flex items-center gap-4">
              <span className="w-12 h-12 rounded-full btn-primary grid place-items-center shrink-0"><Icon n="star" size={20} /></span>
              <div className="flex-1 min-w-0"><div className="font-extrabold">{p.name}</div><div className="text-xs font-bold text-mu">{p.sessions} session{p.sessions === 1 ? '' : 's'} · last {friendlyDate(p.last)} · best on {friendlyDate(p.date)}</div></div>
              <div className="text-right"><div className="text-2xl font-extrabold">{p.best}<span className="text-sm">{unitOf(p.mode)}</span></div>{p.reps ? <div className="text-xs font-bold text-mu">for {p.reps} reps</div> : null}</div>
            </li>))}
        </ul>
        {!prs.length && <p className="text-mu font-semibold">Personal bests appear here once you log sets with reps, weight or time.</p>}
      </>}
    </div>
  )
}
