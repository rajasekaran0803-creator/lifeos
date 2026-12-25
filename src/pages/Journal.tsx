import { useEffect, useMemo, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type JournalEntry } from '../db'
import { getOrCreateEntry, updateEntry } from '../db/modules'
import { addDays, toISO, todayISO } from '../lib/date'
import { Icon } from '../components/Icon'
import { cn } from '../lib/cn'

const MOODS = ['Rough', 'Low', 'Okay', 'Good', 'Great'], ENERGY = ['Drained', 'Low', 'Steady', 'High', 'Charged']
// Writing prompts are fixed text that rotates by weekday; they are not saved anywhere.
const PROMPTS = ['What is one thing you want to remember about today?', 'What gave you energy today, and what drained it?', 'What are you looking forward to?', 'What did you learn today?', 'Who or what are you grateful for right now?', 'What would make tomorrow a good day?', 'What is on your mind that you have not said out loud?']
const longDate = (iso: string) => new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

/** Consecutive days with a written entry, counted back from today (today not yet written does not break it). */
export function journalStreak(dates: Set<string>, today: string) {
  let d = new Date(today + 'T00:00:00'), n = 0
  if (!dates.has(today)) d = addDays(d, -1)
  while (dates.has(toISO(d))) { n++; d = addDays(d, -1) }
  return n
}

const Scale = ({ label, names, value, onPick }: { label: string; names: string[]; value?: number; onPick: (n: number) => void }) => (
  <div><p className="text-sm font-extrabold mb-1">{label}</p>
    <div role="radiogroup" aria-label={label} className="flex gap-1.5 flex-wrap">{names.map((nm, i) => <button key={nm} role="radio" aria-checked={value === i + 1} onClick={() => onPick(i + 1)} className={cn('h-11 px-4 rounded-full text-sm font-bold', value === i + 1 ? 'bg-lime text-[#1F1F1F]' : 'bg-sf2')}>{nm}</button>)}</div></div>
)

export function Journal() {
  const entries = useLiveQuery(() => db.journal.filter((e) => !e.deletedAt).toArray(), [], [])
  const [date, setDate] = useState(todayISO()); const [q, setQ] = useState('')
  const [entry, setEntry] = useState<JournalEntry | null>(null)
  useEffect(() => { getOrCreateEntry(date).then(setEntry) }, [date])
  const live = entries.find((e) => e.id === entry?.id) ?? entry
  const [body, setBody] = useState(''); const [grat, setGrat] = useState(['', '', '']); const loaded = useRef<string | null>(null); const dirty = useRef(false)
  useEffect(() => { if (live && loaded.current !== live.id) { loaded.current = live.id; setBody(live.body); setGrat([...live.gratitude, '', '', ''].slice(0, 3)); dirty.current = false } }, [live])
  useEffect(() => { if (!live || !dirty.current) return; const t = setTimeout(() => { updateEntry(live.id, { body, gratitude: grat }); dirty.current = false }, 600); return () => clearTimeout(t) }, [body, grat, live?.id])
  // a quick-capture line added elsewhere shows up when the page is not being edited
  useEffect(() => { if (live && !dirty.current && live.body !== body) setBody(live.body) }, [live?.body])

  const written = useMemo(() => entries.filter((e) => e.body.trim() || e.gratitude.some(Boolean) || e.mood), [entries])
  const streak = journalStreak(new Set(written.filter((e) => e.body.trim()).map((e) => e.date)), todayISO())
  const past = written.filter((e) => e.date !== date && (!q.trim() || (e.body + ' ' + e.gratitude.join(' ')).toLowerCase().includes(q.trim().toLowerCase()))).sort((a, b) => b.date.localeCompare(a.date))
  const trend = Array.from({ length: 14 }, (_, i) => { const d = toISO(addDays(new Date(), i - 13)); const e = entries.find((x) => x.date === d); return { d, mood: e?.mood, energy: e?.energy } })
  const pts = (k: 'mood' | 'energy') => trend.map((t, i) => (t[k] ? `${(i / 13) * 300},${130 - (t[k]! - 1) * 28}` : null)).filter(Boolean).join(' ')
  const hasTrend = trend.some((t) => t.mood || t.energy)

  return (
    <div className="flex flex-col gap-5">
      <header className="flex items-end gap-3 flex-wrap"><div className="mr-auto"><h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Journal</h1>
        <p className="text-mu font-semibold text-sm">{streak ? `${streak} day${streak > 1 ? 's' : ''} in a row` : 'Write a few lines to start a streak'}</p></div>
        <label className="text-sm font-bold flex flex-col gap-1">Date<input type="date" max={todayISO()} value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className="h-11 rounded-full bg-sf px-4 font-semibold" /></label></header>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] items-start">
        <section aria-label="Entry" className="rounded-[32px] bg-sf p-6 flex flex-col gap-4">
          <div><h2 className="text-xl font-extrabold">{longDate(date)}</h2><p className="text-sm text-mu font-semibold">{PROMPTS[new Date(date + 'T00:00:00').getDay()]}</p></div>
          {live && <>
            <Scale label="Mood" names={MOODS} value={live.mood} onPick={(n) => updateEntry(live.id, { mood: live.mood === n ? undefined : n })} />
            <Scale label="Energy" names={ENERGY} value={live.energy} onPick={(n) => updateEntry(live.id, { energy: live.energy === n ? undefined : n })} />
            <label className="flex flex-col gap-1 text-sm font-extrabold">Your entry
              <textarea value={body} onChange={(e) => { dirty.current = true; setBody(e.target.value) }} placeholder="What’s on your mind?" className="rounded-3xl bg-sf2 p-4 font-medium text-base min-h-48 leading-relaxed" /></label>
            <fieldset className="flex flex-col gap-2"><legend className="text-sm font-extrabold mb-1">Three things I’m grateful for</legend>
              {grat.map((g, i) => <input key={i} aria-label={`Gratitude ${i + 1}`} value={g} onChange={(e) => { dirty.current = true; setGrat(grat.map((x, j) => j === i ? e.target.value : x)) }} className="h-12 rounded-full bg-sf2 px-5 font-semibold" />)}</fieldset>
            <p className="text-xs text-mu font-semibold">Saved automatically on this device{live ? '' : ''}.</p></>}
        </section>
        <div className="flex flex-col gap-5">
          <section aria-label="Mood trend" className="rounded-[32px] bg-ink text-[#F2F2EE] p-5">
            <h2 className="font-extrabold mb-2">Last 14 days</h2>
            {hasTrend ? <><svg viewBox="-8 0 316 140" width="100%" role="img" aria-label="Mood and energy over the last 14 days"><g stroke="#4a4a47"><line x1="0" y1="130" x2="300" y2="130" /><line x1="0" y1="74" x2="300" y2="74" /><line x1="0" y1="18" x2="300" y2="18" /></g>
              {trend.map((t, i) => t.mood ? <circle key={'m' + i} cx={(i / 13) * 300} cy={130 - (t.mood - 1) * 28} r="5" fill="#CADB78" /> : null)}
              {trend.map((t, i) => t.energy ? <circle key={'e' + i} cx={(i / 13) * 300} cy={130 - (t.energy - 1) * 28} r="4" fill="#ABA1D9" /> : null)}
              {pts('mood') && <polyline points={pts('mood')} fill="none" stroke="#CADB78" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />}
              {pts('energy') && <polyline points={pts('energy')} fill="none" stroke="#ABA1D9" strokeWidth="4" strokeDasharray="2 8" strokeLinecap="round" />}</svg>
              <p className="text-xs font-bold flex gap-4"><span className="text-lime">— Mood</span><span className="text-lav">··· Energy</span></p></>
              : <p className="text-sm text-[#C9C9C2] font-semibold">Choose a mood or energy level in your entries and the trend shows up here.</p>}
          </section>
          <section aria-label="Past entries" className="rounded-[32px] bg-sf p-5 flex flex-col gap-2">
            <h2 className="font-extrabold">Past entries</h2>
            <div className="flex items-center gap-2 h-11 rounded-full bg-sf2 px-4"><Icon n="search" size={16} /><label className="sr-only" htmlFor="js">Search entries</label><input id="js" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search entries" className="flex-1 bg-transparent outline-none font-semibold min-w-0" /></div>
            {past.map((e) => <button key={e.id} onClick={() => { setDate(e.date); window.scrollTo({ top: 0 }) }} className="text-left rounded-3xl bg-sf2 px-4 py-3 min-h-14"><span className="font-extrabold text-sm flex gap-2"><span className="flex-1">{longDate(e.date)}</span>{e.mood && <span className="text-xs">{MOODS[e.mood - 1]}</span>}</span><span className="text-xs font-semibold text-mu line-clamp-2">{e.body.trim() || e.gratitude.filter(Boolean).join(', ')}</span></button>)}
            {!past.length && <p className="text-sm text-mu font-semibold">{written.length ? 'No other entries match.' : 'Nothing written yet.'}</p>}
          </section>
        </div>
      </div>
    </div>
  )
}
