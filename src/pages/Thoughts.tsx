import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type ThoughtTone } from '../db'
import { addGood, saveThought, deleteThought, restoreThought } from '../db/more'
import { hourLabel, lastDays, stats, timeline } from '../lib/thoughts'
import { friendlyDate, todayISO } from '../lib/date'
import { useThoughtCfg } from '../store/thoughts'
import { useToast } from '../store/toast'
import { Icon } from '../components/Icon'
import { cn } from '../lib/cn'

export const TONES: { id: ThoughtTone; label: string; cls: string; dot: string }[] = [
  { id: 'positive', label: 'Positive', cls: 'bg-lime text-[#1F1F1F]', dot: 'bg-lime' },
  { id: 'neutral', label: 'Neutral', cls: 'bg-sf2 text-tx', dot: 'bg-[#C9C9C2]' },
  { id: 'negative', label: 'Negative', cls: 'btn-danger', dot: 'bg-[#B91C1C]' }
]
const field = 'rounded-3xl bg-sf px-4 py-3 font-semibold w-full resize-none'
const card = 'rounded-[32px] bg-sf border border-bd p-5 flex flex-col gap-3'

export function Thoughts() {
  const all = useLiveQuery(() => db.thoughts.filter((t) => !t.deletedAt).toArray(), [], [])
  const cfg = useThoughtCfg(); const push = useToast((s) => s.push)
  const [sp, setSp] = useSearchParams()
  const today = todayISO(); const nowH = new Date().getHours()
  const wanted = Number(sp.get('hour')); const [hour, setHour] = useState(sp.get('hour') && wanted >= 0 && wanted <= nowH ? wanted : nowH)
  const cur = all.find((t) => t.date === today && t.hour === hour)
  const [note, setNote] = useState(''); const [reframe, setReframe] = useState(''); const [saved, setSaved] = useState('')
  useEffect(() => { setNote(cur?.note ?? ''); setReframe(cur?.reframe ?? ''); setSaved('') }, [cur?.id, hour]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (sp.get('hour')) { sp.delete('hour'); setSp(sp, { replace: true }) } }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const line = useMemo(() => timeline(all, today, cfg.start, cfg.end), [all, today, cfg.start, cfg.end])
  const outside = hour < cfg.start || hour > cfg.end
  const week = stats(all, lastDays(today)); const day = stats(all, [today])
  const aff = cfg.affirmations.filter(Boolean); const affirmation = aff.length ? aff[(new Date().getDate() + hour) % aff.length] : ''
  const [q, setQ] = useState('')
  const recent = all.filter((t) => !q.trim() || `${t.note ?? ''} ${t.reframe ?? ''}`.toLowerCase().includes(q.trim().toLowerCase())).sort((a, b) => (b.date + String(b.hour).padStart(2, '0')).localeCompare(a.date + String(a.hour).padStart(2, '0'))).slice(0, 30)

  const choose = async (tone: ThoughtTone) => { await saveThought(tone, { note, reframe, hour }); setSaved(tone === 'negative' ? 'Saved. What would you rather think?' : 'Saved') }
  const saveText = async () => { if (!cur) return; await saveThought(cur.tone, { note, reframe, hour }); setSaved('Saved') }

  return (
    <div className="flex flex-col gap-5 max-w-3xl">
      <header><h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Thoughts</h1><p className="text-mu font-semibold text-sm">Listen to your thoughts every hour</p></header>

      <section aria-label="Check in" className={card}>
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h2 className="font-extrabold text-xl">{hourLabel(hour)} check-in</h2>
          {outside && <span className="text-xs font-bold text-mu">Outside your active hours</span>}
        </div>
        <p className="text-lg font-bold">What are you thinking right now?</p>
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="How is the thought">
          {TONES.map((t) => <button key={t.id} onClick={() => choose(t.id)} aria-pressed={cur?.tone === t.id}
            className={cn('h-12 rounded-full font-extrabold text-sm flex items-center justify-center gap-2', t.cls, cur?.tone === t.id && 'ring-4 ring-lav')}>{cur?.tone === t.id && <Icon n="check" size={16} sw={3} />}{t.label}</button>)}
        </div>
        <p role="status" aria-live="polite" className="text-sm font-bold min-h-5">{saved}</p>
        {cur && <>
          <label className="flex flex-col gap-1 font-bold text-sm">Note (optional)
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="What was I thinking?" className={field} /></label>
          {cur.tone === 'negative' && <label className="flex flex-col gap-1 font-bold text-sm">What would I rather think?
            <textarea value={reframe} onChange={(e) => setReframe(e.target.value)} rows={2} placeholder="I handle one step at a time, and I am on track." className={cn(field, 'border-2 border-lime')} /></label>}
          <button onClick={saveText} className="h-12 px-6 rounded-full btn-primary font-extrabold self-start">Save</button>
        </>}
        {affirmation && <div className="rounded-3xl bg-lav/50 p-4 text-sm"><p className="font-extrabold">Your affirmation</p><p className="font-semibold">{affirmation}</p></div>}
      </section>

      <section aria-label="Today" className={card}>
        <div className="flex items-baseline justify-between"><h2 className="font-extrabold text-xl">Today</h2><span className="text-sm font-bold text-mu">{day.total} of {line.filter((s) => !s.future).length} check-ins</span></div>
        <div className="flex gap-1.5 flex-wrap" role="list">
          {line.map((s) => {
            const tone = TONES.find((t) => t.id === s.tone)
            return <button key={s.hour} role="listitem" disabled={s.future} onClick={() => setHour(s.hour)} aria-label={`${hourLabel(s.hour)}: ${tone?.label ?? (s.future ? 'not yet' : 'missed')}`}
              className={cn('w-11 flex flex-col items-center gap-1 py-1 rounded-2xl', hour === s.hour && 'bg-sf2', s.future && 'opacity-40')}>
              <span className={cn('w-4 h-4 rounded-full', tone ? tone.dot : 'border border-mu')} aria-hidden="true" />
              <span className="text-[11px] font-bold text-mu">{hourLabel(s.hour).replace(' ', '')}</span></button>
          })}
        </div>
        <div className="flex gap-4 text-xs font-bold text-mu flex-wrap">{TONES.map((t) => <span key={t.id} className="flex items-center gap-1.5"><span className={cn('w-3 h-3 rounded-full', t.dot)} />{t.label}</span>)}<span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full border border-mu" />Missed</span></div>
      </section>

      <section aria-label="This week" className={card}>
        <h2 className="font-extrabold text-xl">Last 7 days</h2>
        {week.total === 0 ? <p className="text-mu font-semibold">Your pattern shows up after a few check-ins.</p> : <>
          <div className="flex justify-between font-bold"><span>Positive thoughts</span><span>{week.positivePct}%</span></div>
          <div className="h-3 rounded-full bg-sf2 overflow-hidden flex" role="img" aria-label={`${week.positive} positive, ${week.neutral} neutral, ${week.negative} negative`}>
            <span className="bg-lime" style={{ width: `${(week.positive / week.total) * 100}%` }} /><span className="bg-[#C9C9C2]" style={{ width: `${(week.neutral / week.total) * 100}%` }} /><span className="bg-[#B91C1C]" style={{ width: `${(week.negative / week.total) * 100}%` }} />
          </div>
          <p className="text-sm font-semibold text-mu">{week.total} check-ins{week.hardestHour != null && ` · Hardest hour: ${hourLabel(week.hardestHour)}`}{week.topWord && ` · Most repeated: ${week.topWord}`}</p>
          {week.hardestHour != null && <div className="rounded-3xl bg-amber p-4 text-sm text-[#1F1F1F]"><p className="font-extrabold">Tip</p><p className="font-semibold">Your {hourLabel(week.hardestHour)} hour is the hardest. Plan a short walk or a break then.</p></div>}
        </>}
      </section>

      <section aria-label="Past thoughts" className={card}>
        <h2 className="font-extrabold text-xl">Past thoughts</h2>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search notes" aria-label="Search thoughts" className="h-12 rounded-full bg-sf2 px-5 font-semibold" />
        <ul className="flex flex-col gap-2">
          {recent.map((t) => { const tn = TONES.find((x) => x.id === t.tone)!; return (
            <li key={t.id} className="rounded-3xl bg-sf2 p-3 flex items-start gap-3">
              <span className={cn('w-3 h-3 rounded-full mt-2 shrink-0', tn.dot)} aria-hidden="true" />
              <div className="flex-1 min-w-0 text-sm"><p className="font-bold text-mu">{friendlyDate(t.date)} · {hourLabel(t.hour)} · {tn.label}</p>
                {t.note && <p className="font-semibold break-words">{t.note}</p>}{t.reframe && <p className="font-semibold break-words text-mu">Rather: {t.reframe}</p>}
                {!t.note && !t.reframe && <p className="text-mu">No note</p>}</div>
              {t.tone === 'positive' && t.note && <button onClick={async () => { await addGood(t.note!, 'other', t.date); push('Saved to Good things') }} aria-label="Save to Good things" className="w-11 h-11 rounded-full btn-icon grid place-items-center shrink-0"><Icon n="spark" size={16} /></button>}
              <button onClick={() => { deleteThought(t.id); push('Check-in deleted', () => restoreThought(t.id)) }} aria-label="Delete check-in" className="w-11 h-11 rounded-full btn-icon text-[#B91C1C] dark:text-[#FCA5A5] grid place-items-center shrink-0"><Icon n="trash" size={16} /></button>
            </li>) })}
          {!recent.length && <li className="text-mu font-semibold">{all.length ? 'No match.' : 'No check-ins yet. Tap a button above to start.'}</li>}
        </ul>
      </section>

      <section aria-label="Check-in settings" className={card}>
        <h2 className="font-extrabold text-xl">Check-in settings</h2>
        <label className="flex items-center gap-3 font-bold"><input type="checkbox" checked={cfg.hourly} onChange={(e) => cfg.set({ hourly: e.target.checked })} className="w-6 h-6 accent-[#232323]" />Remind me every hour</label>
        <div className="flex gap-3 flex-wrap">
          {([['start', 'From'], ['end', 'Until']] as const).map(([k, l]) => <label key={k} className="flex flex-col gap-1 font-bold text-sm">{l}
            <select value={cfg[k]} onChange={(e) => { const v = Number(e.target.value); cfg.set(k === 'start' ? { start: Math.min(v, cfg.end) } : { end: Math.max(v, cfg.start) }) }} className="h-12 rounded-full bg-sf2 px-4 font-semibold">
              {Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{hourLabel(h)}</option>)}</select></label>)}
        </div>
        <label className="flex items-center gap-3 font-bold"><input type="checkbox" checked={cfg.sound} onChange={(e) => cfg.set({ sound: e.target.checked })} className="w-6 h-6 accent-[#232323]" />Play a sound</label>
        <label className="flex flex-col gap-1 font-bold text-sm">Your affirmations (one per line)
          <textarea defaultValue={cfg.affirmations.join('\n')} onBlur={(e) => cfg.set({ affirmations: e.target.value.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 10) })} rows={3} placeholder="I attract good things with ease." className={cn(field, 'bg-sf2')} /></label>
        <p className="text-sm font-semibold text-mu">Reminders ring while LifeOS is open. For reminders when it is closed, download the phone calendar file on the Timer & alarms page.</p>
        <button onClick={() => 'Notification' in window ? Notification.requestPermission() : alert('Notifications are not supported in this browser.')} className="h-12 px-6 rounded-full btn-secondary font-extrabold self-start">Allow notifications</button>
      </section>
    </div>
  )
}
