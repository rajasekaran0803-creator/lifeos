import type { DragEvent } from 'react'
import type { Task, Priority } from '../db'
import { setStatus, deleteTask, restoreTask } from '../db/tasks'
import { friendlyDate } from '../lib/date'
import { Icon } from './Icon'
import { cn } from '../lib/cn'
import { useSel } from '../store/selection'
import { useToast } from '../store/toast'

const TONE: Record<Priority, string> = {
  urgent: 'bg-[#232323] text-[#F2F2EE]', high: 'bg-lav text-[#1F1F1F]', medium: 'bg-lime text-[#1F1F1F]',
  low: 'bg-[#E3E3DD] text-[#1F1F1F]', none: 'bg-sf text-tx'
}
const LABEL: Record<Priority, string> = { urgent: 'Urgent', high: 'High', medium: 'Medium', low: 'Low', none: 'No priority' }

export const dragTask = (e: DragEvent, id: string) => { e.dataTransfer.setData('text/task-id', id); e.dataTransfer.effectAllowed = 'move' }

export function TaskCard({ t, conflict }: { t: Task; conflict?: boolean }) {
  const open = useSel((s) => s.open); const push = useToast((s) => s.push)
  const done = t.status === 'done'
  const overdue = !done && t.dueDate && t.dueDate < new Date().toISOString().slice(0, 10)
  return (
    <article draggable onDragStart={(e) => dragTask(e, t.id)}
      className={cn('rounded-[28px] p-4 flex flex-col gap-2 cursor-grab', TONE[t.priority], conflict && 'ring-4 ring-amber')}>
      <div className="flex items-start gap-2">
        <button onClick={() => setStatus(t.id, done ? 'todo' : 'done')} aria-label={done ? `Mark "${t.title}" not done` : `Complete "${t.title}"`} aria-pressed={done}
          className={cn('w-8 h-8 mt-0.5 rounded-full grid place-items-center shrink-0 border-2 border-current relative before:absolute before:-inset-2 before:content-[""]', done && 'bg-[#1F1F1F] text-lime border-transparent')}>
          {done && <Icon n="check" size={16} sw={3} />}
        </button>
        <button onClick={() => open(t.id)} className={cn('flex-1 text-left font-extrabold leading-snug min-h-11 flex items-center', done && 'line-through opacity-60')} aria-label={`Open "${t.title}"`}>{t.title}</button>
        <button onClick={() => { deleteTask(t.id); push('Task deleted', () => restoreTask(t.id)) }} aria-label={`Delete "${t.title}"`} className="w-11 h-11 -mr-2 grid place-items-center rounded-full opacity-60 hover:opacity-100"><Icon n="trash" size={16} /></button>
      </div>
      <div className="flex items-center flex-wrap gap-x-3 gap-y-1 text-xs font-bold pl-10">
        <span className="flex items-center gap-1"><Icon n="clock" size={13} />{friendlyDate(t.dueDate)}{t.startTime ? ` · ${t.startTime}` : ''}{overdue ? ' · overdue' : ''}</span>
        {t.recurrence && <span className="flex items-center gap-1"><Icon n="repeat" size={13} />{t.recurrence}</span>}
        {t.priority !== 'none' && <span className="px-2.5 py-0.5 rounded-full border-2 border-current">{LABEL[t.priority]}</span>}
        {t.tags.map((g) => <span key={g} className="opacity-80">#{g}</span>)}
        {conflict && <span className="px-2.5 py-0.5 rounded-full bg-amber text-[#1F1F1F]">Conflict</span>}
      </div>
    </article>
  )
}
