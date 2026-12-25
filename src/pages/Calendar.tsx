import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Task } from '../db'
import { updateTask } from '../db/tasks'
import { addDays, toISO, todayISO } from '../lib/date'
import { DEFAULT_DURATION, findConflicts, layoutLanes, fromMin, range, toMin } from '../lib/schedule'
import { dragTask } from '../components/TaskCard'
import { useSel } from '../store/selection'
import { cn } from '../lib/cn'
import { Icon } from '../components/Icon'

const START = 7, END = 21, PX = 48 // px per hour
const HOURS = Array.from({ length: END - START }, (_, i) => START + i)
const mondayOf = (d: Date) => addDays(d, -((d.getDay() + 6) % 7))

export function Calendar() {
  const tasks = useLiveQuery(() => db.tasks.filter((t) => !t.deletedAt).toArray(), [], [])
  const [week, setWeek] = useState(() => mondayOf(new Date()))
  const open = useSel((s) => s.open)
  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i))
  const iso = days.map(toISO)
  const conflicts = findConflicts(tasks)
  const unscheduled = tasks.filter((t) => t.status !== 'done' && (!t.dueDate || !t.startTime))
  const today = todayISO()

  const drop = (e: React.DragEvent, date: string) => {
    e.preventDefault()
    const id = e.dataTransfer.getData('text/task-id'); if (!id) return
    const y = e.clientY - e.currentTarget.getBoundingClientRect().top
    const mins = Math.max(START * 60, Math.min(END * 60 - 15, Math.round(((y / PX) * 60 + START * 60) / 15) * 15))
    updateTask(id, { dueDate: date, startTime: fromMin(mins), status: 'todo' })
  }
  const place = (t: Task) => {
    const r = range(t)!
    return { top: ((r[0] - START * 60) / 60) * PX, height: Math.max(24, ((r[1] - r[0]) / 60) * PX - 2) }
  }
  const nConf = new Set(tasks.filter((t) => conflicts.has(t.id) && iso.includes(t.dueDate ?? '')).map((t) => t.dueDate)).size

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-3 flex-wrap">
        <h1 className="text-4xl font-extrabold tracking-tight mr-auto">{days[0].toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} – {days[6].toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</h1>
        <button onClick={() => setWeek(addDays(week, -7))} aria-label="Previous week" className="w-11 h-11 rounded-full bg-sf grid place-items-center rotate-180"><Icon n="arrow" /></button>
        <button onClick={() => setWeek(mondayOf(new Date()))} className="h-11 px-5 rounded-full bg-ink text-[#F2F2EE] font-extrabold text-sm">Today</button>
        <button onClick={() => setWeek(addDays(week, 7))} aria-label="Next week" className="w-11 h-11 rounded-full bg-sf grid place-items-center"><Icon n="arrow" /></button>
      </div>
      {nConf > 0 && <p className="rounded-full bg-amber text-[#1F1F1F] font-bold text-sm px-5 py-3" role="alert">{nConf} {nConf === 1 ? 'day has' : 'days have'} overlapping blocks. Drag one to a free slot or open it to change its time.</p>}

      <div className="grid gap-5 xl:grid-cols-[1fr_280px] items-start">
        <div className="bg-sf rounded-[32px] p-3 overflow-x-auto">
          <div className="min-w-[760px]">
            <div className="grid grid-cols-[48px_repeat(7,1fr)] sticky top-0">
              <div />
              {days.map((d) => (
                <div key={+d} className="text-center py-2 text-xs font-bold text-mu">{d.toLocaleDateString('en-GB', { weekday: 'short' })}
                  <div className={cn('mx-auto mt-1 w-9 h-9 rounded-full grid place-items-center text-base font-extrabold', toISO(d) === today ? 'bg-lime text-[#1F1F1F]' : 'text-tx')}>{d.getDate()}</div></div>
              ))}
            </div>
            <div className="grid grid-cols-[48px_repeat(7,1fr)]">
              <div className="relative" style={{ height: PX * HOURS.length }}>{HOURS.map((h, i) => <div key={h} style={{ top: i * PX - 7 }} className="absolute text-[11px] text-mu font-bold">{String(h).padStart(2, '0')}:00</div>)}</div>
              {iso.map((date) => (
                <div key={date} onDragOver={(e) => e.preventDefault()} onDrop={(e) => drop(e, date)}
                  className={cn('relative border-l border-bd', date === today && 'bg-lime/20')} style={{ height: PX * HOURS.length }}
                  role="group" aria-label={`Schedule for ${date}`}>
                  {HOURS.map((h, i) => <div key={h} className="absolute inset-x-0 border-t border-bd" style={{ top: i * PX }} />)}
                  {(() => { const day = tasks.filter((t) => t.dueDate === date && t.startTime && toMin(t.startTime) >= START * 60 && toMin(t.startTime) < END * 60); const lanes = layoutLanes(day); return day.map((t) => {
                    const { top, height } = place(t); const [lane, n] = lanes.get(t.id) ?? [0, 1]
                    return (
                      <button key={t.id} draggable onDragStart={(e) => dragTask(e, t.id)} onClick={() => open(t.id)}
                        style={{ top, height, left: `calc(${(lane / n) * 100}% + 2px)`, width: `calc(${100 / n}% - 4px)` }} aria-label={`${t.title}, ${t.startTime}${conflicts.has(t.id) ? ', conflict' : ''}`}
                        className={cn('absolute rounded-2xl px-2 py-1 text-left text-xs font-extrabold overflow-hidden',
                          t.priority === 'urgent' ? 'bg-[#232323] text-[#F2F2EE]' : t.priority === 'high' ? 'bg-lav text-[#1F1F1F]' : 'bg-lime text-[#1F1F1F]',
                          t.status === 'done' && 'opacity-50 line-through', conflicts.has(t.id) && 'bg-amber text-[#1F1F1F] border-2 border-[#1F1F1F]')}>
                        {t.title}<div className="font-semibold opacity-80">{t.startTime}</div>
                      </button>
                    )
                  }) })()}
                </div>
              ))}
            </div>
          </div>
        </div>

        <section aria-label="Unscheduled tasks" className="bg-sf rounded-[32px] p-5 flex flex-col gap-3">
          <h2 className="font-extrabold flex justify-between">Unscheduled <span className="text-mu text-sm">{unscheduled.length}</span></h2>
          <p className="text-xs text-mu font-semibold">Drag a task onto the grid to give it a time slot ({DEFAULT_DURATION} min unless it has a duration).</p>
          {unscheduled.map((t) => (
            <div key={t.id} draggable onDragStart={(e) => dragTask(e, t.id)}
              className="rounded-3xl bg-lav/60 px-4 py-3 text-sm font-extrabold cursor-grab flex items-center justify-between gap-2">
              <button onClick={() => open(t.id)} className="text-left min-h-8">{t.title}</button>
              <span className="text-xs font-bold">{t.durationMin ? `${t.durationMin}m` : ''}</span>
            </div>
          ))}
          {!unscheduled.length && <p className="text-mu text-sm font-semibold">Everything has a time slot.</p>}
        </section>
      </div>
    </div>
  )
}
