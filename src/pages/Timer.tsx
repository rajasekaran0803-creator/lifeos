import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import { addAlarm, updateAlarm, deleteAlarm, restoreAlarm } from '../db/more'
import { DAY_NAMES, daysLabel, nextRing } from '../lib/alarms'
import { buildIcs, downloadIcs } from '../lib/ics'
import { focusKey, notify } from '../lib/ring'
import { hourLabel } from '../lib/thoughts'
import { todayISO } from '../lib/date'
import { fmt, timeLeft, useTimer, type TimerMode } from '../store/timer'
import { useThoughtCfg } from '../store/thoughts'
import { useToast } from '../store/toast'
import { Icon } from '../components/Icon'
import { cn } from '../lib/cn'

const until = (d: Date) => { const m = Math.max(1, Math.round((d.getTime() - Date.now()) / 60000)); return m < 60 ? `${m} min` : m < 1440 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${Math.round(m / 1440)} days` }
const card = 'rounded-[32px] bg-sf border border-bd p-5 flex flex-col gap-3'
type Tab = 'alarms' | TimerMode
const TABS: [Tab, string][] = [['alarms', 'Alarms'], ['focus', 'Focus'], ['timer', 'Timer'], ['rest', 'Rest']]
const FOCUS = [{ w: 25, b: 5 }, { w: 50, b: 10 }]
const QUICK = [1, 5, 10, 15]
const REST = [30, 60, 90, 120]

export function useTick(on: boolean) { const [, set] = useState(0); useEffect(() => { if (!on) return; const id = setInterval(() => set((n) => n + 1), 250); return () => clearInterval(id) }, [on]) }

export function Timer() {
  const [tab, setTab] = useState<Tab>('alarms')
  return (
    <div className="flex flex-col gap-5 max-w-3xl">
      <header><h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Timer &amp; alarms</h1><p className="text-mu font-semibold text-sm">Alarms, focus rounds, timers and workout rest</p></header>
      <div role="tablist" className="flex gap-2 flex-wrap">
        {TABS.map(([id, l]) => <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={cn('h-11 px-5 rounded-full font-bold text-sm', tab === id ? 'bg-lime text-[#1F1F1F]' : 'bg-sf')}>{l}</button>)}
      </div>
      {tab === 'alarms' ? <Alarms /> : <Clock mode={tab} />}
    </div>
  )
}

function Clock({ mode }: { mode: TimerMode }) {
  const t = useTimer(); const running = !!t.endsAt; const mine = t.mode === mode && (running || t.pausedLeft != null)
  useTick(running)
  const focus = useLiveQuery(async () => (await db.settings.get(focusKey()))?.value as { count: number; minutes: number } | undefined, [], undefined)
  const [label, setLabel] = useState(''); const [custom, setCustom] = useState('')
  const left = mine ? timeLeft(t) : 0
  const pct = mine && t.totalMs ? Math.min(100, ((t.totalMs - left) / t.totalMs) * 100) : 0
  const go = (min: number, brk = 0) => { if (!(min > 0)) return; t.start({ mode, ms: Math.round(min * 60000), label: label.trim(), brk }); 'Notification' in window && Notification.permission === 'default' && Notification.requestPermission() }
  const presets = mode === 'focus' ? FOCUS.map((p) => ({ l: `${p.w} + ${p.b}`, run: () => go(p.w, p.b) })) : mode === 'timer' ? QUICK.map((m) => ({ l: `${m} min`, run: () => go(m) })) : REST.map((s) => ({ l: `${s}s`, run: () => go(s / 60) }))
  return (
    <section aria-label={mode} className={card}>
      <div className="text-center py-4">
        <p className="text-6xl font-extrabold tabular-nums" role="timer" aria-label={mine ? `${fmt(left)} left` : 'Not running'}>{mine ? fmt(left) : mode === 'rest' ? '01:00' : mode === 'focus' ? '25:00' : '05:00'}</p>
        <p className="font-bold text-mu mt-1">{mine ? `${t.phase === 'break' ? 'Break' : mode === 'focus' ? 'Focus' : mode === 'rest' ? 'Rest' : 'Timer'}${t.label && t.phase !== 'break' ? ` · ${t.label}` : ''}` : 'Pick a length to start'}</p>
        <div className="h-2 rounded-full bg-sf2 mt-4 mx-6 overflow-hidden" aria-hidden="true"><span className="block h-full bg-lime" style={{ width: `${pct}%` }} /></div>
      </div>
      {mine ? <div className="flex gap-2 justify-center">
        {running ? <button onClick={t.pause} className="h-12 px-6 rounded-full btn-primary font-extrabold flex items-center gap-2"><Icon n="pause" size={18} />Pause</button>
          : <button onClick={t.resume} className="h-12 px-6 rounded-full btn-primary font-extrabold flex items-center gap-2"><Icon n="play" size={18} />Resume</button>}
        <button onClick={t.reset} className="h-12 px-6 rounded-full btn-secondary font-extrabold">Reset</button>
      </div> : <>
        {mode === 'focus' && <label className="flex flex-col gap-1 font-bold text-sm">Working on (optional)<input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Plan taxes" className="h-12 rounded-full bg-sf2 px-5 font-semibold" /></label>}
        <div className="flex gap-2 flex-wrap justify-center">{presets.map((p) => <button key={p.l} onClick={p.run} className="h-12 px-6 rounded-full btn-primary font-extrabold">{p.l}</button>)}</div>
        {mode !== 'rest' && <form onSubmit={(e) => { e.preventDefault(); go(Number(custom), mode === 'focus' ? Math.round(Number(custom) / 5) : 0); setCustom('') }} className="flex gap-2 justify-center items-center">
          <input value={custom} onChange={(e) => setCustom(e.target.value.replace(/\D/g, '').slice(0, 3))} inputMode="numeric" placeholder="Minutes" aria-label="Custom minutes" className="h-12 w-28 rounded-full bg-sf2 px-5 font-semibold text-center" />
          <button className="h-12 px-6 rounded-full btn-secondary font-extrabold">Start</button></form>}
      </>}
      {mode === 'focus' && <p className="text-center text-sm font-bold text-mu">Today: {focus?.count ?? 0} focus session{focus?.count === 1 ? '' : 's'} · {focus ? `${Math.floor(focus.minutes / 60) ? `${Math.floor(focus.minutes / 60)} h ` : ''}${focus.minutes % 60} min` : '0 min'}</p>}
      {mode === 'rest' && <p className="text-center text-sm font-semibold text-mu">Also start a rest from any workout with its Rest button.</p>}
    </section>
  )
}

function Alarms() {
  const alarms = useLiveQuery(() => db.alarms.filter((a) => !a.deletedAt).toArray(), [], []).sort((a, b) => a.time.localeCompare(b.time))
  const cfg = useThoughtCfg(); const push = useToast((s) => s.push)
  const [time, setTime] = useState('07:00'); const [label, setLabel] = useState(''); const [days, setDays] = useState<number[]>([]); const [open, setOpen] = useState(false)
  const toggle = (d: number) => setDays((x) => x.includes(d) ? x.filter((y) => y !== d) : [...x, d])
  const add = async (e: React.FormEvent) => { e.preventDefault(); if (!/^\d{2}:\d{2}$/.test(time)) return; await addAlarm(label, time, days); setLabel(''); setDays([]); setOpen(false); 'Notification' in window && Notification.permission === 'default' && Notification.requestPermission() }
  const exportIcs = async () => {
    const tasks = await db.tasks.filter((t) => !t.deletedAt).toArray()
    downloadIcs(buildIcs({ today: todayISO(), hourly: { enabled: cfg.hourly, start: cfg.start, end: cfg.end }, alarms, tasks }))
  }
  return (<>
    <section aria-label="Alarms" className={card}>
      <div className="flex items-center justify-between"><h2 className="font-extrabold text-xl">Alarms</h2><button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="h-11 px-5 rounded-full btn-primary font-extrabold flex items-center gap-1.5"><Icon n="plus" size={16} />New</button></div>
      {open && <form onSubmit={add} className="rounded-3xl bg-sf2 p-4 flex flex-col gap-3">
        <div className="flex gap-2 flex-wrap">
          <label className="flex flex-col gap-1 font-bold text-sm">Time<input type="time" value={time} onChange={(e) => setTime(e.target.value)} required className="h-12 rounded-full bg-sf px-4 font-semibold" /></label>
          <label className="flex flex-col gap-1 font-bold text-sm flex-1 min-w-40">Label<input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Workout" className="h-12 rounded-full bg-sf px-5 font-semibold" /></label>
        </div>
        <div role="group" aria-label="Repeat on" className="flex gap-1.5 flex-wrap">{DAY_NAMES.map((n, d) => <button type="button" key={n} aria-pressed={days.includes(d)} onClick={() => toggle(d)} className={cn('h-11 w-12 rounded-full font-bold text-sm', days.includes(d) ? 'bg-lime text-[#1F1F1F]' : 'bg-sf')}>{n}</button>)}</div>
        <p className="text-xs font-bold text-mu">{daysLabel(days)}</p>
        <button className="h-12 px-6 rounded-full btn-primary font-extrabold self-start">Save alarm</button>
      </form>}
      <div className="rounded-3xl bg-sf2 p-4 flex items-center gap-3">
        <div className="flex-1"><p className="font-extrabold">Hourly check-in</p><p className="text-sm font-semibold text-mu">Every hour, {hourLabel(cfg.start)} to {hourLabel(cfg.end)}. Change hours on the Thoughts page.</p></div>
        <Switch on={cfg.hourly} label="Hourly check-in" onChange={(v) => cfg.set({ hourly: v })} />
      </div>
      <ul className="flex flex-col gap-2">
        {alarms.map((a) => <li key={a.id} className="rounded-3xl bg-sf2 p-4 flex items-center gap-3">
          <div className="flex-1 min-w-0"><p className="text-2xl font-extrabold tabular-nums">{a.time}</p><p className="text-sm font-semibold text-mu truncate">{a.label} · {daysLabel(a.days)}{a.enabled ? ` · rings in ${until(nextRing(a))}` : ''}</p></div>
          <Switch on={a.enabled} label={`${a.label} at ${a.time}`} onChange={(v) => updateAlarm(a.id, { enabled: v })} />
          <button onClick={() => { deleteAlarm(a.id); push('Alarm deleted', () => restoreAlarm(a.id)) }} aria-label={`Delete alarm ${a.label} at ${a.time}`} className="w-11 h-11 rounded-full btn-icon text-[#B91C1C] dark:text-[#FCA5A5] grid place-items-center"><Icon n="trash" size={16} /></button>
        </li>)}
        {!alarms.length && <li className="text-mu font-semibold">No custom alarms yet. Tap New to add one for a workout, journal or medicine.</li>}
      </ul>
      <p className="text-sm font-semibold text-mu">Alarms ring with sound and a notification while LifeOS is open or installed. If the phone puts the app to sleep, use the phone reminders below.</p>
      <button onClick={() => 'Notification' in window ? Notification.requestPermission().then((p) => { if (p === 'granted') void notify('LifeOS', 'Notifications are on') }) : alert('Notifications are not supported in this browser.')} className="h-12 px-6 rounded-full btn-secondary font-extrabold self-start">Allow notifications</button>
    </section>
    <section aria-label="Phone reminders" className={card}>
      <h2 className="font-extrabold text-xl">Ring on your phone</h2>
      <p className="font-semibold text-mu text-sm">Download once and add it to your phone calendar. Your calendar then rings the hourly check-ins, your alarms and your timed tasks, even when LifeOS is closed.</p>
      <ol className="text-sm font-semibold list-decimal pl-5"><li>Tap Download calendar file.</li><li>Open the file on your phone.</li><li>Choose Add to calendar.</li></ol>
      <button onClick={exportIcs} className="h-12 px-6 rounded-full btn-primary font-extrabold self-start flex items-center gap-2"><Icon n="bell" size={18} />Download calendar file</button>
      <p className="text-xs font-bold text-mu">Download again after you change alarms or hours. Remove the old calendar entries first so they do not double up.</p>
    </section>
  </>)
}

function Switch({ on, label, onChange }: { on: boolean; label: string; onChange: (v: boolean) => void }) {
  return <button role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={cn('relative w-14 h-8 rounded-full shrink-0 before:absolute before:-inset-2 before:content-[""]', on ? 'bg-lime' : 'bg-bd')}>
    <span className={cn('absolute top-1 w-6 h-6 rounded-full bg-white border border-bd transition-all', on ? 'left-7' : 'left-1')} /></button>
}
