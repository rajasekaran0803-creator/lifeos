import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Priority, type Recurrence, type Status } from '../db'
import { deleteTask, restoreTask, updateTask } from '../db/tasks'
import { useSel } from '../store/selection'
import { useToast } from '../store/toast'
import { Icon } from './Icon'
import { cn } from '../lib/cn'
import { monthKey, weekStart } from '../lib/period'
import { todayISO } from '../lib/date'

const PRI: Priority[] = ['none', 'low', 'medium', 'high', 'urgent']
const STA: Status[] = ['inbox', 'todo', 'doing', 'waiting', 'done']
const field = 'h-12 rounded-full bg-sf2 px-5 font-semibold w-full'

export function TaskDrawer() {
  const { openId, open } = useSel()
  const push = useToast((s) => s.push)
  const goals = useLiveQuery(() => db.goals.filter((g) => !g.deletedAt).toArray(), [], [])
  const projects = useLiveQuery(() => db.projects.filter((p) => !p.deletedAt).toArray(), [], [])
  const task = useLiveQuery(() => (openId ? db.tasks.get(openId) : undefined), [openId])
  const [title, setTitle] = useState(''); const [notes, setNotes] = useState(''); const [tags, setTags] = useState('')
  useEffect(() => { if (task) { setTitle(task.title); setNotes(task.notes ?? ''); setTags(task.tags.join(', ')) } }, [task?.id])
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && open(null); addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [open])
  if (!openId || !task) return null
  const save = (p: Parameters<typeof updateTask>[1]) => updateTask(task.id, p)
  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-black/40" onClick={() => open(null)}>
      <aside role="dialog" aria-modal="true" aria-label="Task details" onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md h-full bg-bg overflow-y-auto p-6 flex flex-col gap-4 rounded-l-[36px]">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold">Task details</h2>
          <button onClick={() => open(null)} aria-label="Close" className="w-11 h-11 rounded-full bg-sf grid place-items-center"><span className="rotate-45"><Icon n="plus" size={20} /></span></button>
        </div>
        <label className="flex flex-col gap-1 text-sm font-bold">Title
          <input className={field} value={title} onChange={(e) => setTitle(e.target.value)} onBlur={() => title.trim() && save({ title: title.trim() })} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1 text-sm font-bold">Date
            <input type="date" className={field} value={task.dueDate ?? ''} onChange={(e) => save({ dueDate: e.target.value || undefined, startTime: e.target.value ? task.startTime : undefined })} />
          </label>
          <label className="flex flex-col gap-1 text-sm font-bold">Start time
            <input type="time" className={field} value={task.startTime ?? ''} onChange={(e) => save({ startTime: e.target.value || undefined })} />
          </label>
          <label className="flex flex-col gap-1 text-sm font-bold">Duration (min)
            <input type="number" min={5} step={5} className={field} value={task.durationMin ?? ''} onChange={(e) => save({ durationMin: Number(e.target.value) || undefined })} />
          </label>
          <label className="flex flex-col gap-1 text-sm font-bold">Status
            <select className={field} value={task.status} onChange={(e) => save({ status: e.target.value as Status, completedAt: e.target.value === 'done' ? Date.now() : undefined })}>
              {STA.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
        </div>
        <div role="radiogroup" aria-label="Priority" className="flex gap-2 flex-wrap">
          {PRI.map((p) => (
            <button key={p} role="radio" aria-checked={task.priority === p} onClick={() => save({ priority: p })}
              className={cn('h-11 px-4 rounded-full font-bold text-sm capitalize', task.priority === p ? 'bg-lime text-[#1F1F1F]' : 'bg-sf')}>{p === 'none' ? 'No priority' : p}</button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1 text-sm font-bold">Repeats
            <select className={field} value={task.recurrence ?? ''} onChange={(e) => save({ recurrence: (e.target.value || undefined) as Recurrence | undefined })}>
              <option value="">Never</option><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm font-bold">Plan for
            <select className={field} disabled={!!task.dueDate} value={task.dueDate ? '' : task.horizon ?? ''} onChange={(e) => { const h = (e.target.value || undefined) as 'week' | 'month' | undefined; save({ horizon: h, horizonKey: h === 'week' ? weekStart(todayISO()) : h === 'month' ? monthKey(todayISO()) : undefined }) }}>
              <option value="">{task.dueDate ? 'Has a date' : 'No plan'}</option><option value="week">This week</option><option value="month">This month</option>
            </select>
          </label>
        </div>
        {task.recurrence && !task.dueDate && <p className="text-xs font-bold text-mu -mt-2">Give this task a date so the next one can be created when you complete it.</p>}
        <label className="flex flex-col gap-1 text-sm font-bold">Tags (comma separated)
          <input className={field} value={tags} onChange={(e) => setTags(e.target.value)} onBlur={() => save({ tags: tags.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean) })} />
        </label>
        <label className="flex flex-col gap-1 text-sm font-bold">Goal
          <select className={field} value={task.goalId ?? ''} onChange={(e) => save({ goalId: e.target.value || undefined })}>
            <option value="">None</option>{goals.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-bold">Project
          <select className={field} value={task.projectId ?? ''} onChange={(e) => save({ projectId: e.target.value || undefined })}>
            <option value="">None</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-bold">Notes
          <textarea className="rounded-3xl bg-sf2 p-4 font-semibold min-h-32" value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={() => save({ notes })} />
        </label>
        <button onClick={() => { const id = task.id; deleteTask(id); open(null); push('Task deleted', () => restoreTask(id)) }}
          className="h-12 rounded-full bg-danger/15 text-danger font-extrabold mt-auto">Delete task</button>
      </aside>
    </div>
  )
}
