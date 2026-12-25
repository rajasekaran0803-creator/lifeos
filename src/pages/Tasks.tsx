import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db, type Status } from '../db'
import { QuickAdd } from '../components/QuickAdd'
import { TaskCard } from '../components/TaskCard'
import { cn } from '../lib/cn'
import { setStatus } from '../db/tasks'
import { findConflicts } from '../lib/schedule'
import { DayView, MonthView, WeekView } from '../components/TaskViews'

const VIEWS = [['day', 'Day'], ['week', 'Week'], ['month', 'Month'], ['board', 'Board']] as const
type View = (typeof VIEWS)[number][0]

const COLS: { id: Status; label: string }[] = [
  { id: 'inbox', label: 'Inbox' }, { id: 'todo', label: 'To do' }, { id: 'doing', label: 'Doing' },
  { id: 'waiting', label: 'Waiting' }, { id: 'done', label: 'Done' }
]

export function Tasks() {
  const tasks = useLiveQuery(() => db.tasks.filter((t) => !t.deletedAt).toArray(), [], [])
  const [view, setViewState] = useState<View>(() => { try { return (localStorage.getItem('tasksView') as View) || 'day' } catch { return 'day' } })
  const setView = (v: View) => { setViewState(v); try { localStorage.setItem('tasksView', v) } catch { /* ignore */ } }
  const [col, setCol] = useState<Status>('todo')
  const [over, setOver] = useState<Status | null>(null)
  const conflicts = findConflicts(tasks)
  const by = (s: Status) => tasks.filter((t) => t.status === s).sort((a, b) => (a.dueDate ?? '9').localeCompare(b.dueDate ?? '9'))
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Tasks</h1>
      <div role="tablist" aria-label="Task view" className="flex gap-2">
        {VIEWS.map(([id, label]) => <button key={id} role="tab" aria-selected={view === id} onClick={() => setView(id)} className={cn('h-11 px-5 rounded-full font-bold text-sm', view === id ? 'bg-lime text-[#1F1F1F]' : 'bg-sf')}>{label}</button>)}
      </div>
      {view === 'day' && <DayView />}{view === 'week' && <WeekView />}{view === 'month' && <MonthView />}
      {view === 'board' && <>
      <QuickAdd />
      {/* Mobile: status pills */}
      <div role="tablist" aria-label="Status" className="lg:hidden flex gap-2 overflow-x-auto -mx-4 px-4">
        {COLS.map((c) => (
          <button key={c.id} role="tab" aria-selected={col === c.id} onClick={() => setCol(c.id)}
            className={cn('h-11 px-4 rounded-full font-bold text-sm whitespace-nowrap flex items-center gap-2', col === c.id ? 'bg-lime text-[#1F1F1F]' : 'bg-sf')}>
            {c.label}<span className="min-w-6 h-6 px-1.5 rounded-full bg-black/10 grid place-items-center text-xs">{by(c.id).length}</span>
          </button>
        ))}
      </div>
      <div className="lg:hidden flex flex-col gap-3">
        {by(col).map((t) => <TaskCard key={t.id} t={t} conflict={conflicts.has(t.id)} />)}
        {!by(col).length && <Empty />}
      </div>
      {/* Desktop: kanban */}
      <div className="hidden lg:grid grid-flow-col auto-cols-[minmax(260px,1fr)] gap-4 items-start overflow-x-auto pb-2">
        {COLS.map((c) => (
          <section key={c.id} aria-label={c.label} onDragOver={(e) => { e.preventDefault(); setOver(c.id) }} onDragLeave={() => setOver(null)} onDrop={(e) => { e.preventDefault(); setOver(null); const id = e.dataTransfer.getData('text/task-id'); if (id) setStatus(id, c.id) }}
            className={cn('flex flex-col gap-3 rounded-[32px] p-2 min-h-40', over === c.id && 'outline-dashed outline-2 outline-mu')}>
            <h2 className="font-extrabold flex items-center gap-2 px-1">{c.label}<span className="text-mu text-sm">{by(c.id).length}</span></h2>
            {by(c.id).map((t) => <TaskCard key={t.id} t={t} conflict={conflicts.has(t.id)} />)}
          </section>
        ))}
      </div>
      </>}
    </div>
  )
}
const Empty = () => <p className="text-mu font-semibold text-center py-10">Nothing here yet. Add a task above.</p>
