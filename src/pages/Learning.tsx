import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type LearnItem, type LearnStatus, type LearnType } from '../db'
import { addLearn, deleteLearn, restoreLearn, updateLearn } from '../db/more'
import { learnPct } from '../lib/learning'
import { friendlyDate } from '../lib/date'
import { useToast } from '../store/toast'
import { Icon } from '../components/Icon'
import { cn } from '../lib/cn'

const TYPES: { id: LearnType; label: string; unit: string }[] = [{ id: 'course', label: 'Course', unit: 'lessons' }, { id: 'certification', label: 'Certification', unit: 'modules' }, { id: 'skill', label: 'Skill', unit: 'hours' }, { id: 'book', label: 'Book', unit: 'pages' }]
const STAT: { id: LearnStatus; label: string }[] = [{ id: 'want', label: 'Want to learn' }, { id: 'learning', label: 'Learning' }, { id: 'done', label: 'Done' }]
const field = 'h-12 rounded-full bg-sf2 px-5 font-semibold w-full min-w-0'

export function Learning() {
  const items = useLiveQuery(() => db.learning.filter((l) => !l.deletedAt).toArray(), [], [])
  const push = useToast((s) => s.push)
  const [tab, setTab] = useState<LearnStatus>('learning'); const [title, setTitle] = useState(''); const [type, setType] = useState<LearnType>('course'); const [open, setOpen] = useState<string | null>(null)
  const list = items.filter((i) => i.status === tab).sort((a, b) => b.updatedAt - a.updatedAt)
  const certs = items.filter((i) => i.type === 'certification' && i.earned).length
  const add = async (e: React.FormEvent) => { e.preventDefault(); if (!title.trim()) return; const l = await addLearn(title, { type, unit: TYPES.find((t) => t.id === type)!.unit }); setTitle(''); setTab('want'); setOpen(l.id) }
  const setStatus = (i: LearnItem, status: LearnStatus) => updateLearn(i.id, { status, completedAt: status === 'done' ? Date.now() : undefined, earned: status === 'done' && i.type === 'certification' ? true : i.earned })

  return (
    <div className="flex flex-col gap-5 max-w-3xl">
      <header><h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Learning</h1><p className="text-mu font-semibold text-sm">{items.length ? `${items.filter((i) => i.status === 'learning').length} in progress · ${items.filter((i) => i.status === 'done').length} finished · ${certs} certificate${certs === 1 ? '' : 's'} earned` : 'Courses, certifications and new things to learn'}</p></header>
      <form onSubmit={add} className="rounded-[32px] bg-ink text-[#F2F2EE] p-4 flex flex-col gap-3">
        <div className="flex items-center gap-2 bg-white/10 rounded-full pl-4 pr-1.5 h-14">
          <label htmlFor="ln" className="sr-only">What do you want to learn?</label>
          <input id="ln" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add a course, certification or skill" autoComplete="off" className="flex-1 bg-transparent outline-none font-semibold placeholder:text-[#A8A8A1] min-w-0" />
          <button disabled={!title.trim()} className="h-11 px-5 rounded-full btn-primary font-extrabold text-sm disabled:opacity-40 flex items-center gap-1.5"><Icon n="plus" size={16} sw={2.6} />Add</button>
        </div>
        <div role="radiogroup" aria-label="Type" className="flex gap-2 flex-wrap">{TYPES.map((t) => <button type="button" key={t.id} role="radio" aria-checked={type === t.id} onClick={() => setType(t.id)} className={cn('h-10 px-4 rounded-full text-xs font-extrabold', type === t.id ? 'bg-lav text-[#1F1F1F]' : 'bg-white/10')}>{t.label}</button>)}</div>
      </form>
      <div role="tablist" aria-label="Learning status" className="flex gap-2 flex-wrap">
        {STAT.map((s) => <button key={s.id} role="tab" aria-selected={tab === s.id} onClick={() => setTab(s.id)} className={cn('h-11 px-4 rounded-full font-bold text-sm flex items-center gap-2', tab === s.id ? 'bg-lime text-[#1F1F1F]' : 'bg-sf')}>{s.label}<span className="min-w-6 h-6 px-1.5 rounded-full bg-black/10 grid place-items-center text-xs">{items.filter((i) => i.status === s.id).length}</span></button>)}
      </div>
      <ul className="flex flex-col gap-3">
        {list.map((i) => { const pct = learnPct(i); const isOpen = open === i.id; const unit = i.unit || TYPES.find((t) => t.id === i.type)!.unit; return (
          <li key={i.id} className={cn('rounded-[28px] p-4 flex flex-col gap-3', i.status === 'done' ? 'bg-lav text-[#1F1F1F]' : i.status === 'learning' ? 'bg-lime text-[#1F1F1F]' : 'bg-sf')}>
            <div className="flex items-start gap-3">
              <span className="w-11 h-11 rounded-full bg-[#232323] text-lime grid place-items-center shrink-0"><Icon n="learn" size={18} /></span>
              <button onClick={() => setOpen(isOpen ? null : i.id)} aria-expanded={isOpen} className="flex-1 text-left min-h-11"><div className="font-extrabold text-lg leading-snug">{i.title}</div>
                <div className="text-xs font-bold opacity-75 capitalize">{i.type}{i.provider ? ` · ${i.provider}` : ''}{i.targetDate ? ` · target ${friendlyDate(i.targetDate)}` : ''}{i.examDate ? ` · exam ${friendlyDate(i.examDate)}` : ''}{i.earned ? ' · certificate earned' : ''}</div></button>
              <button onClick={() => { deleteLearn(i.id); push(`${i.title} deleted`, () => restoreLearn(i.id)) }} aria-label={`Delete ${i.title}`} className="w-11 h-11 grid place-items-center rounded-full btn-icon text-[#B91C1C] dark:text-[#FCA5A5]"><Icon n="trash" size={16} /></button>
            </div>
            {(i.status !== 'want' || i.total) && <div className="pl-14"><div className="flex justify-between text-xs font-extrabold mb-1"><span>{i.total ? `${i.done ?? 0} of ${i.total} ${unit}` : 'Set a total below to track progress'}</span><span>{pct}%</span></div>
              <div className="hat h-3.5 rounded-full bg-black/10 p-[3px]" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${i.title} progress`}><div className="h-2 rounded-full bg-[#232323]" style={{ width: `${pct}%` }} /></div></div>}
            <div className="pl-14 flex gap-2 flex-wrap">
              {i.status === 'want' && <button onClick={() => setStatus(i, 'learning')} className="h-11 px-5 rounded-full bg-[#232323] text-[#F2F2EE] font-extrabold text-sm">Start learning</button>}
              {i.status === 'learning' && <>
                {!!i.total && <button onClick={() => updateLearn(i.id, { done: Math.min(i.total!, (i.done ?? 0) + 1) })} className="h-11 px-5 rounded-full bg-white/60 font-extrabold text-sm">+1 {unit.replace(/s$/, '')}</button>}
                <button onClick={() => setStatus(i, 'done')} className="h-11 px-5 rounded-full bg-[#232323] text-[#F2F2EE] font-extrabold text-sm">Mark as done</button></>}
              {i.status === 'done' && <button onClick={() => setStatus(i, 'learning')} className="h-11 px-5 rounded-full bg-white/60 font-extrabold text-sm">Back to learning</button>}
            </div>
            {isOpen && (
              <div className="pl-14 grid gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1 text-sm font-bold">Provider<input defaultValue={i.provider} onBlur={(e) => updateLearn(i.id, { provider: e.target.value.trim() || undefined })} placeholder="Udemy, Coursera, PMI…" className={field} /></label>
                <label className="flex flex-col gap-1 text-sm font-bold">Link<input defaultValue={i.url} onBlur={(e) => updateLearn(i.id, { url: e.target.value.trim() || undefined })} placeholder="https://" className={field} /></label>
                <label className="flex flex-col gap-1 text-sm font-bold">Done so far<input type="number" min={0} defaultValue={i.done ?? ''} onBlur={(e) => updateLearn(i.id, { done: Number(e.target.value) || 0 })} className={field} /></label>
                <label className="flex flex-col gap-1 text-sm font-bold">Total ({unit})<input type="number" min={0} defaultValue={i.total ?? ''} onBlur={(e) => updateLearn(i.id, { total: Number(e.target.value) || undefined })} className={field} /></label>
                <label className="flex flex-col gap-1 text-sm font-bold">Target date<input type="date" defaultValue={i.targetDate ?? ''} onChange={(e) => updateLearn(i.id, { targetDate: e.target.value || undefined })} className={field} /></label>
                {i.type === 'certification' && <label className="flex flex-col gap-1 text-sm font-bold">Exam date<input type="date" defaultValue={i.examDate ?? ''} onChange={(e) => updateLearn(i.id, { examDate: e.target.value || undefined })} className={field} /></label>}
                {i.type === 'certification' && <label className="flex items-center gap-3 text-sm font-bold min-h-11"><input type="checkbox" checked={!!i.earned} onChange={(e) => updateLearn(i.id, { earned: e.target.checked })} className="w-6 h-6" />Certificate earned</label>}
                <label className="flex flex-col gap-1 text-sm font-bold sm:col-span-2">Notes<textarea defaultValue={i.notes} onBlur={(e) => updateLearn(i.id, { notes: e.target.value })} className="rounded-3xl bg-sf2 text-tx p-4 font-semibold min-h-20" /></label>
                {i.url && /^https?:\/\//.test(i.url) && <a href={i.url} target="_blank" rel="noreferrer noopener" className="sm:col-span-2 text-sm font-extrabold underline min-h-11 flex items-center">Open link</a>}
              </div>)}
          </li>) })}
      </ul>
      {!list.length && <p className="text-mu font-semibold">{tab === 'want' ? 'Nothing on your wish-to-learn list yet.' : tab === 'learning' ? 'Nothing in progress. Start one from “Want to learn”.' : 'Nothing finished yet.'}</p>}
    </div>
  )
}
