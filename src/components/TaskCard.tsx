import type { DragEvent } from 'react'
import type { Task, Priority } from '../db'
import { setStatus, deleteTask, restoreTask } from '../db/tasks'
import { friendlyDate } from '../lib/date'
import { Icon } from './Icon'
import { cn } from '../lib/cn'
import { useSel } from '../store/selection'
import { useToast } from '../store/toast'

const DOT: Record<Priority, string> = {
  urgent: 'bg-[#EF4444]', high: 'bg-lav', medium: 'bg-lime', low: 'bg-[#C9C9C2]', none: 'bg-transparent border border-bd'
}
const TAG: Record<Priority, string> = {
  urgent: 'bg-[#232323] text-[#F2F2EE] dark:bg-[#F2F2EE] dark:text-[#232323]', high: 'bg-[#E6E2F6] text-[#3C3489]', medium: 'bg-[#EEF3CF] text-[#3F4A10]',
  low: 'bg-sf2 text-mu', none: ''
}
const LABEL: Record<Priority, string> = { urgent: 'Urgent', high: 'High', medium: 'Medium', low: 'Low', none: 'No priority' }

export const dragTask = (e: DragEvent, id: string) => { e.dataTransfer.setData('text/task-id', id); e.dataTransfer.effectAllowed = 'move' }

export function TaskCard({ t, conflict }: { t: Task; conflict?: boolean }) {
  const open = useSel((s) => s.open); const push = useToast((s) => s.push)
  const done = t.status === 'done'
  const overdue = !done && t.dueDate && t.dueDate < new Date().toISOString().slice(0, 10)
  return (
    <article draggable onDragStart={(e) => dragTask(e, t.id)}
      className={cn('rounded-3xl p-4 flex flex-col gap-2 cursor-grab bg-sf border border-bd', conflict && 'ring-4 ring-amber')}>
      <div className="flex items-start gap-2">
        <button onClick={() => setStatus(t.id, done ? 'todo' : 'done')} aria-label={done ? `Mark "${t.title}" not done` : `Complete "${t.title}"`} aria-pressed={done}
          className={cn('w-8 h-8 mt-0.5 rounded-full grid place-items-center shrink-0 border-2 border-mu relative before:absolute before:-inset-2 before:content-[""]', done && 'bg-lime text-[#1F1F1F] border-transparent')}>
          {done && <Icon n="check" size={16} sw={3} />}
        </button>
        <button onClick={() => open(t.id)} className={cn('flex-1 text-left font-extrabold leading-snug min-h-11 flex items-center', done && 'line-through opacity-60')} aria-label={`Open "${t.title}"`}>{t.title}</button>
        <button onClick={() => { deleteTask(t.id); push('Task deleted', () => restoreTask(t.id)) }} aria-label={`Delete "${t.title}"`} className="w-11 h-11 -mr-2 grid place-items-center rounded-full btn-icon text-[#B91C1C] dark:text-[#FCA5A5]"><Icon n="trash" size={16} /></button>
      </div>
      <div className="flex items-center flex-wrap gap-x-3 gap-y-1 text-xs font-bold pl-10 text-mu">
        <span className="flex items-center gap-1"><Icon n="clock" size={13} />{friendlyDate(t.dueDate)}{t.startTime ? ` · ${t.startTime}` : ''}{overdue && <span className="text-danger dark:text-[#FCA5A5] font-extrabold"> · overdue</span>}</span>
        {t.recurrence && <span className="flex items-center gap-1"><Icon n="repeat" size={13} />{t.recurrence}</span>}
        {t.priority !== 'none' && <span className={cn('px-2.5 py-0.5 rounded-full flex items-center gap-1.5', TAG[t.priority])}><span className={cn('w-2 h-2 rounded-full', DOT[t.priority])} aria-hidden="true" />{LABEL[t.priority]}</span>}
        {t.tags.map((g) => <span key={g} className="opacity-80">#{g}</span>)}
        {conflict && <span className="px-2.5 py-0.5 rounded-full bg-amber text-[#1F1F1F]">Conflict</span>}
      </div>
    </article>
  )
}
