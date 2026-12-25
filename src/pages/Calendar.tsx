import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Priority, type Task } from '../db'
import { createTask, updateTask } from '../db/tasks'
import { addDays, toISO, todayISO } from '../lib/date'
import { DEFAULT_DURATION, findConflicts, layoutLanes, fromMin, range, toMin } from '../lib/schedule'
import { dragTask } from '../components/TaskCard'
import { useSel } from '../store/selection'
import { cn } from '../lib/cn'
import { Icon } from '../components/Icon'

const START = 0, END = 24, PX = 48 // whole day, px per hour
const HOURS = Array.from({ length: END - START }, (_, i) => START + i)
const mondayOf = (d: Date) => addDays(d, -((d.getDay() + 6) % 7))
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n))
const label = (h: number) => `${String(h).padStart(2, '0')}:00`
const minAt = (clientY: number, el: HTMLElement) => clamp(((clientY - el.getBoundingClientRect().top) / PX) * 60 + START * 60, 0, END * 60)

interface Draft { date: string; start: number; end: number; x: number; y: number }

/** Small "new task" card that opens where you double-click or drag, like Teams. */
function NewTask({ d, onClose }: { d: Draft; onClose: () => void }) {
  const [title, setTitle] = useState(''); const [date, setDate] = useState(d.date)
  const [from, setFrom] = useState(fromMin(Math.min(d.start, 1439))); const [to, setTo] = useState(fromMin(Math.min(d.end, 1439)))
  const [pri, setPri] = useState<Priority>('none')
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => { ref.current?.focus() }, [])
  const w = Math.min(340, window.innerWidth - 16)
  const left = clamp(d.x + 12, 8, window.innerWidth - w - 8), top = clamp(d.y - 24, 8, Math.max(8, window.innerHeight - 400))
  const bad = !title.trim() || !from || !to || toMin(to) <= toMin(from)
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); if (!title.trim() || !from) return
    const dur = to && toMin(to) > toMin(from) ? toMin(to) - toMin(from) : DEFAULT_DURATION
    await createTask({ title: title.trim(), dueDate: date, startTime: from, durationMin: dur, priority: pri, status: 'todo' }); onClose()
  }
  const f = 'h-11 rounded-full bg-sf2 px-4 font-semibold w-full min-w-0'
  return (
    <div className="fixed inset-0 z-40" onMouseDown={onClose}>
      <form role="dialog" aria-label="New task" onMouseDown={(e) => e.stopPropagation()} onSubmit={save} onKeyDown={(e) => e.key === 'Escape' && onClose()}
        style={{ left, top, width: w }} className="absolute bg-bg rounded-[28px] shadow-2xl border border-bd p-4 flex flex-col gap-3">
        <label className="sr-only" htmlFor="nt-title">Task title</label>
        <input id="nt-title" ref={ref} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add a title" autoComplete="off" className="h-12 rounded-full bg-sf2 px-5 font-extrabold text-lg" />
        <div className="grid grid-cols-2 gap-2">
          <label className="flex flex-col gap-1 text-xs font-bold col-span-2">Date<input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={f} /></label>
          <label className="flex flex-col gap-1 text-xs font-bold">Start<input type="time" step={300} value={from} onChange={(e) => setFrom(e.target.value)} className={f} /></label>
          <label className="flex flex-col gap-1 text-xs font-bold">End<input type="time" step={300} value={to} onChange={(e) => setTo(e.target.value)} className={f} aria-invalid={!!to && !!from && toMin(to) <= toMin(from)} /></label>
          <label className="flex flex-col gap-1 text-xs font-bold col-span-2">Priority<select value={pri} onChange={(e) => setPri(e.target.value as Priority)} className={f}>{(['none', 'low', 'medium', 'high', 'urgent'] as Priority[]).map((p) => <option key={p} value={p}>{p === 'none' ? 'No priority' : p}</option>)}</select></label>
        </div>
        {!!to && !!from && toMin(to) <= toMin(from) && <p role="alert" className="text-xs font-bold text-danger">End time must be after the start.</p>}
        <div className="flex gap-2 justify-end">
          <button type="button" onClick={onClose} className="h-11 px-5 rounded-full bg-sf font-extrabold text-sm">Cancel</button>
          <button disabled={bad} className="h-11 px-6 rounded-full bg-[#232323] text-[#F2F2EE] font-extrabold text-sm disabled:opacity-40">Save</button>
        </div>
      </form>
    </div>
  )
}

export function Calendar() {
  const tasks = useLiveQuery(() => db.tasks.filter((t) => !t.deletedAt).toArray(), [], [])
  const [view, setView] = useState<'week' | 'day'>(() => (typeof window !== 'undefined' && window.innerWidth < 1024 ? 'day' : 'week'))
  const [anchor, setAnchor] = useState(() => new Date())
  const open = useSel((s) => s.open)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [sel, setSel] = useState<{ date: string; a: number; b: number } | null>(null)
  const [resize, setResize] = useState<{ id: string; dur: number } | null>(null)
  const [now, setNow] = useState(() => new Date())
  const scroller = useRef<HTMLDivElement>(null)
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 60_000); return () => clearInterval(t) }, [])
  useEffect(() => { const h = new Date().getHours(); if (scroller.current) scroller.current.scrollTop = Math.max(0, (h - 1) * PX) }, [view])

  const days = view === 'day' ? [anchor] : Array.from({ length: 7 }, (_, i) => addDays(mondayOf(anchor), i))
  const iso = days.map(toISO)
  const conflicts = findConflicts(tasks)
  const unscheduled = tasks.filter((t) => t.status !== 'done' && (!t.dueDate || !t.startTime))
  const today = todayISO()
  const nowMin = now.getHours() * 60 + now.getMinutes()
  const step = view === 'day' ? 1 : 7

  const drop = (e: React.DragEvent, date: string) => {
    e.preventDefault()
    const id = e.dataTransfer.getData('text/task-id'); if (!id) return
    const mins = clamp(Math.round(minAt(e.clientY, e.currentTarget as HTMLElement) / 15) * 15, 0, END * 60 - 15)
    updateTask(id, { dueDate: date, startTime: fromMin(mins), status: 'todo' })
  }
  const place = (t: Task) => {
    const r = range(t)!; const dur = resize?.id === t.id ? resize.dur : r[1] - r[0]
    return { top: ((r[0] - START * 60) / 60) * PX, height: Math.max(22, (dur / 60) * PX - 2), dur }
  }
  const onBlock = (e: React.SyntheticEvent) => !!(e.target as HTMLElement).closest('[data-block]')

  const dbl = (e: React.MouseEvent<HTMLDivElement>, date: string) => {
    if (onBlock(e)) return
    const m = Math.floor(minAt(e.clientY, e.currentTarget) / 30) * 30
    setDraft({ date, start: m, end: Math.min(m + 30, 1440), x: e.clientX, y: e.clientY })
  }
  const down = (e: React.PointerEvent<HTMLDivElement>, date: string) => {
    if (e.button !== 0 || e.pointerType === 'touch' || onBlock(e)) return
    e.currentTarget.setPointerCapture(e.pointerId); const m = minAt(e.clientY, e.currentTarget); setSel({ date, a: m, b: m })
  }
  const move = (e: React.PointerEvent<HTMLDivElement>) => { if (sel) setSel({ ...sel, b: minAt(e.clientY, e.currentTarget) }) }
  const up = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!sel) return
    const lo = Math.min(sel.a, sel.b), hi = Math.max(sel.a, sel.b)
    if (hi - lo >= 15) { const s = Math.floor(lo / 15) * 15; setDraft({ date: sel.date, start: s, end: Math.min(Math.max(Math.ceil(hi / 15) * 15, s + 15), 1440), x: e.clientX, y: e.clientY }) }
    setSel(null)
  }
  const startResize = (e: React.PointerEvent, t: Task) => {
    e.stopPropagation(); e.preventDefault(); const el = e.currentTarget as HTMLElement; el.setPointerCapture(e.pointerId)
    const s = toMin(t.startTime!); const col = el.closest('[data-col]') as HTMLElement
    const calc = (y: number) => clamp(Math.round((minAt(y, col) - s) / 15) * 15, 15, END * 60 - s)
    setResize({ id: t.id, dur: t.durationMin ?? DEFAULT_DURATION })
    const mv = (ev: PointerEvent) => setResize({ id: t.id, dur: calc(ev.clientY) })
    const end = (ev: PointerEvent) => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', end); updateTask(t.id, { durationMin: calc(ev.clientY) }); setResize(null) }
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', end)
  }
  const nConf = new Set(tasks.filter((t) => conflicts.has(t.id) && iso.includes(t.dueDate ?? '')).map((t) => t.dueDate)).size
  const title = view === 'day' ? days[0].toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' }) : `${days[0].toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} – ${days[6].toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`
  const cols = `48px repeat(${days.length}, minmax(0, 1fr))`
  const newNow = () => { const m = Math.min(Math.ceil((now.getHours() * 60 + now.getMinutes() + 1) / 30) * 30, 1410); setDraft({ date: iso.includes(today) ? today : iso[0], start: m, end: m + 30, x: window.innerWidth / 2 - 170, y: 140 }) }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2 flex-wrap">
        <h1 className="text-3xl lg:text-4xl font-extrabold tracking-tight mr-auto">{title}</h1>
        <div role="radiogroup" aria-label="Calendar view" className="flex gap-1 bg-sf rounded-full p-1">{(['day', 'week'] as const).map((v) => <button key={v} role="radio" aria-checked={view === v} onClick={() => setView(v)} className={cn('h-10 px-4 rounded-full text-sm font-extrabold capitalize', view === v ? 'bg-[#232323] text-[#F2F2EE]' : '')}>{v}</button>)}</div>
        <button onClick={() => setAnchor(addDays(anchor, -step))} aria-label={`Previous ${view}`} className="w-11 h-11 rounded-full bg-sf grid place-items-center rotate-180"><Icon n="arrow" /></button>
        <button onClick={() => setAnchor(new Date())} className="h-11 px-5 rounded-full bg-ink text-[#F2F2EE] font-extrabold text-sm">Today</button>
        <button onClick={() => setAnchor(addDays(anchor, step))} aria-label={`Next ${view}`} className="w-11 h-11 rounded-full bg-sf grid place-items-center"><Icon n="arrow" /></button>
        <button onClick={newNow} className="h-11 px-5 rounded-full bg-lime text-[#1F1F1F] font-extrabold text-sm flex items-center gap-1.5"><Icon n="plus" size={16} sw={2.6} />New task</button>
      </div>
      <p className="hidden lg:block text-xs font-semibold text-mu -mt-2">Double-click a time slot to add a task. Drag across empty space to pick a time range. Drag a task to move it, or pull its bottom edge to change the length.</p>
      {nConf > 0 && <p className="rounded-full bg-amber text-[#1F1F1F] font-bold text-sm px-5 py-3" role="alert">{nConf} {nConf === 1 ? 'day has' : 'days have'} overlapping blocks. Drag one to a free slot or open it to change its time.</p>}

      <div className="grid gap-5 xl:grid-cols-[1fr_280px] items-start">
        <div ref={scroller} className="bg-sf rounded-[32px] p-3 overflow-auto max-h-[calc(100vh-16rem)] min-h-[420px]">
          <div className={view === 'week' ? 'min-w-[760px]' : ''}>
            <div className="grid sticky top-0 z-20 bg-sf" style={{ gridTemplateColumns: cols }}>
              <div />
              {days.map((d) => (
                <div key={+d} className="text-center py-2 text-xs font-bold text-mu">{d.toLocaleDateString('en-GB', { weekday: 'short' })}
                  <div className={cn('mx-auto mt-1 w-9 h-9 rounded-full grid place-items-center text-base font-extrabold', toISO(d) === today ? 'bg-lime text-[#1F1F1F]' : 'text-tx')}>{d.getDate()}</div></div>
              ))}
            </div>
            <div className="grid" style={{ gridTemplateColumns: cols }}>
              <div className="relative" style={{ height: PX * HOURS.length }}>{HOURS.map((h, i) => i > 0 && <div key={h} style={{ top: i * PX - 7 }} className="absolute text-[11px] text-mu font-bold">{label(h)}</div>)}</div>
              {iso.map((date) => {
                const day = tasks.filter((t) => t.dueDate === date && t.startTime); const lanes = layoutLanes(day)
                return (
                  <div key={date} data-col onDragOver={(e) => e.preventDefault()} onDrop={(e) => drop(e, date)}
                    onDoubleClick={(e) => dbl(e, date)} onPointerDown={(e) => down(e, date)} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setSel(null)}
                    className={cn('relative border-l border-bd select-none', date === today && 'bg-lime/20')} style={{ height: PX * HOURS.length }}
                    role="group" aria-label={`Schedule for ${date}. Double-click to add a task.`}>
                    {HOURS.map((h, i) => <div key={h} className="absolute inset-x-0 border-t border-bd pointer-events-none" style={{ top: i * PX }}><div className="border-t border-dashed border-bd opacity-60 mt-6" /></div>)}
                    {day.map((t) => {
                      const { top, height, dur } = place(t); const [lane, n] = lanes.get(t.id) ?? [0, 1]; const tall = height >= 40
                      const end = fromMin(Math.min(toMin(t.startTime!) + dur, 1439))
                      return (
                        <button key={t.id} data-block draggable onDragStart={(e) => { if (resize) return e.preventDefault(); dragTask(e, t.id) }} onClick={() => open(t.id)}
                          title={`${t.title}, ${t.startTime}–${end}`}
                          style={{ top, height, left: `calc(${(lane / n) * 100}% + 2px)`, width: `calc(${100 / n}% - 4px)` }} aria-label={`${t.title}, ${t.startTime} to ${end}${conflicts.has(t.id) ? ', conflict' : ''}`}
                          className={cn('absolute rounded-xl px-2 py-1 text-left text-xs font-extrabold overflow-hidden shadow-sm',
                            t.priority === 'urgent' ? 'bg-[#232323] text-[#F2F2EE]' : t.priority === 'high' ? 'bg-lav text-[#1F1F1F]' : 'bg-lime text-[#1F1F1F]',
                            t.status === 'done' && 'opacity-50 line-through', conflicts.has(t.id) && 'bg-amber text-[#1F1F1F] border-2 border-[#1F1F1F]')}>
                          <div className={tall ? 'break-words' : 'truncate'}>{t.title}{!tall && <span className="font-semibold opacity-80"> · {t.startTime}</span>}</div>
                          {tall && <div className="font-semibold opacity-80">{t.startTime} – {end}</div>}
                          <span data-handle aria-hidden="true" onPointerDown={(e) => startResize(e, t)} onMouseDown={(e) => e.preventDefault()} onClick={(e) => e.stopPropagation()} className="absolute inset-x-0 bottom-0 h-2 cursor-ns-resize"><span className="block mx-auto mt-1 w-6 h-0.5 rounded-full bg-current opacity-40" /></span>
                        </button>
                      )
                    })}
                    {sel?.date === date && Math.abs(sel.b - sel.a) >= 5 && (() => { const lo = Math.floor(Math.min(sel.a, sel.b) / 15) * 15, hi = Math.max(Math.ceil(Math.max(sel.a, sel.b) / 15) * 15, lo + 15); return (
                      <div className="absolute inset-x-1 rounded-xl border-2 border-dashed border-[#232323] bg-lav/50 px-2 py-1 text-xs font-extrabold pointer-events-none" style={{ top: (lo / 60) * PX, height: ((hi - lo) / 60) * PX }}>New task · {fromMin(lo)} – {fromMin(Math.min(hi, 1439))}</div>) })()}
                    {date === today && <div className="absolute inset-x-0 z-10 pointer-events-none" style={{ top: ((nowMin - START * 60) / 60) * PX }} aria-hidden="true"><div className="h-0.5 bg-danger" /><div className="absolute -left-1.5 -top-[5px] w-3 h-3 rounded-full bg-danger" /></div>}
                  </div>
                )
              })}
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
      {draft && <NewTask d={draft} onClose={() => setDraft(null)} />}
    </div>
  )
}
