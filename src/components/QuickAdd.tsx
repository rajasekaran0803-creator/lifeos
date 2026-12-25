import { useMemo, useState } from 'react'
import { parseQuickAdd } from '../lib/parse'
import { quickAdd } from '../db/tasks'
import { friendlyDate } from '../lib/date'
import type { Task } from '../db'
import { Icon } from './Icon'

export function QuickAdd({ defaults, hint }: { defaults?: Partial<Task>; hint?: string }) {
  const [v, setV] = useState('')
  const p = useMemo(() => parseQuickAdd(v), [v])
  const chips = [p.dueDate && friendlyDate(p.dueDate), p.startTime, p.priority && `${p.priority}`, p.durationMin && `${p.durationMin} min`, ...p.tags.map((t) => `#${t}`)].filter(Boolean) as string[]
  const submit = async (e: React.FormEvent) => { e.preventDefault(); if (await quickAdd(v, defaults)) setV('') }
  return (
    <form onSubmit={submit} className="rounded-[32px] bg-ink text-[#F2F2EE] p-4 flex flex-col gap-3">
      <div className="flex items-center gap-2 bg-white/10 rounded-full pl-4 pr-1.5 h-14">
        <label htmlFor="qa" className="sr-only">Quick add task</label>
        <input id="qa" value={v} onChange={(e) => setV(e.target.value)} placeholder="Submit report tomorrow at 10am high priority #work"
          className="flex-1 bg-transparent outline-none font-semibold placeholder:text-[#A8A8A1] min-w-0" autoComplete="off" />
        <button type="submit" disabled={!p.title} className="h-11 px-5 rounded-full bg-lime text-[#1F1F1F] font-extrabold text-sm disabled:opacity-40 flex items-center gap-1.5"><Icon n="plus" size={16} sw={2.6} />Add</button>
      </div>
      <div className="flex gap-2 flex-wrap text-xs font-bold min-h-7" aria-live="polite">
        {chips.length ? <><span className="text-[#C9C9C2] self-center">We understood:</span>{chips.map((c) => <span key={c} className="px-3 py-1.5 rounded-full bg-lav text-[#1F1F1F]">{c}</span>)}</>
          : <span className="text-[#A8A8A1]">{hint ?? 'Try dates, times, priority, #tags and durations like 30m.'}</span>}
      </div>
    </form>
  )
}
