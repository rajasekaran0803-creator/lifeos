import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Project, type ProjectStatus } from '../db'
import { createProject, deleteProject, restoreProject, updateProject } from '../db/modules'
import { createTask, setStatus } from '../db/tasks'
import { friendlyDate, todayISO } from '../lib/date'
import { earnings, money, projectValue } from '../lib/freelance'
import { useUI } from '../store/ui'
import { useToast } from '../store/toast'
import { useSel } from '../store/selection'
import { Icon } from '../components/Icon'
import { cn } from '../lib/cn'

const COLS: { id: ProjectStatus; label: string }[] = [{ id: 'planned', label: 'To do' }, { id: 'active', label: 'In progress' }, { id: 'done', label: 'Completed' }]
const TONE: Record<Project['color'], string> = { lime: 'bg-lime text-[#1F1F1F]', lav: 'bg-lav text-[#1F1F1F]', ink: 'bg-[#232323] text-[#F2F2EE]', amber: 'bg-amber text-[#1F1F1F]', gray: 'bg-[#E3E3DD] text-[#1F1F1F]' }
const COLORS = Object.keys(TONE) as Project['color'][]
const field = 'h-12 rounded-full bg-sf2 px-5 font-semibold w-full min-w-0'

export function Projects() {
  const projects = useLiveQuery(() => db.projects.filter((p) => !p.deletedAt).toArray(), [], [])
  const tasks = useLiveQuery(() => db.tasks.filter((t) => !t.deletedAt && !!t.projectId).toArray(), [], [])
  const notes = useLiveQuery(() => db.notes.filter((n) => !n.deletedAt && !!n.projectId).toArray(), [], [])
  const cur$ = useUI((s) => s.currency)
  const push = useToast((s) => s.push); const openTask = useSel((s) => s.open)
  const [name, setName] = useState(''); const [sel, setSel] = useState<string | null>(null); const [tt, setTt] = useState('')
  const [tab, setTab] = useState<ProjectStatus>('active')
  const progress = (id: string) => { const t = tasks.filter((x) => x.projectId === id); const d = t.filter((x) => x.status === 'done').length; return { total: t.length, done: d, pct: t.length ? Math.round((d / t.length) * 100) : 0 } }
  const cur = projects.find((p) => p.id === sel)
  const add = async (e: React.FormEvent) => { e.preventDefault(); if (!name.trim()) return; const p = await createProject(name, { color: COLORS[projects.length % COLORS.length] }); setName(''); setSel(p.id) }

  const Card = ({ p }: { p: Project }) => { const pr = progress(p.id); return (
    <article draggable onDragStart={(e) => e.dataTransfer.setData('text/project-id', p.id)} className={cn('rounded-[28px] p-4 flex flex-col gap-2', TONE[p.color], sel === p.id && 'ring-4 ring-tx')}>
      <button onClick={() => setSel(sel === p.id ? null : p.id)} aria-expanded={sel === p.id} className="text-left min-h-11"><h3 className="font-extrabold text-lg leading-snug">{p.name}</h3>
        <p className="text-xs font-bold opacity-75">{p.client ? `${p.client} · ` : ''}{p.dueDate ? `Due ${friendlyDate(p.dueDate)} · ` : ''}{projectValue(p) ? `${money(projectValue(p), cur$)}${p.payment === 'paid' ? ' paid' : p.payment === 'invoiced' ? ' invoiced' : ''} · ` : ''}{pr.total ? `${pr.done} of ${pr.total} tasks` : 'No tasks yet'}</p></button>
      <div className="hat h-3.5 rounded-full bg-black/10 p-[3px]" role="progressbar" aria-valuenow={pr.pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${p.name} progress`}><div className={cn('h-2 rounded-full', p.color === 'ink' ? 'bg-lime' : 'bg-[#232323]')} style={{ width: `${pr.pct}%` }} /></div>
    </article>) }

  return (
    <div className="flex flex-col gap-5">
      <header><h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Projects</h1><p className="text-mu font-semibold text-sm">Progress comes from the tasks linked to each project</p></header>
      {projects.some((p) => projectValue(p)) && (() => { const e = earnings(projects, todayISO().slice(0, 7)); return (
        <section aria-label="Earnings" className="grid grid-cols-3 gap-3">
          {[['Paid this month', e.paid, 'bg-lime text-[#1F1F1F]'], ['Waiting for payment', e.outstanding, 'bg-lav text-[#1F1F1F]'], ['Not invoiced', e.notInvoiced, 'bg-sf']].map(([l, v, c]) => <div key={l as string} className={`rounded-[28px] p-4 ${c}`}><p className="text-xs font-extrabold">{l}</p><p className="text-xl lg:text-2xl font-extrabold">{money(v as number, cur$)}</p></div>)}
        </section>) })()}
      <form onSubmit={add} className="rounded-[32px] bg-ink text-[#F2F2EE] p-4 flex items-center gap-2 pl-6">
        <label htmlFor="pn" className="sr-only">New project</label>
        <input id="pn" value={name} onChange={(e) => setName(e.target.value)} placeholder="New project name" autoComplete="off" className="flex-1 bg-transparent outline-none font-semibold placeholder:text-[#A8A8A1] min-w-0 h-12" />
        <button disabled={!name.trim()} className="h-12 px-5 rounded-full btn-primary font-extrabold text-sm disabled:opacity-40 flex items-center gap-1.5"><Icon n="plus" size={16} sw={2.6} />Add</button>
      </form>

      {/* mobile status tabs */}
      <div role="tablist" aria-label="Status" className="lg:hidden flex gap-2 flex-wrap">
        {COLS.map((c) => <button key={c.id} role="tab" aria-selected={tab === c.id} onClick={() => setTab(c.id)} className={cn('h-11 px-4 rounded-full font-bold text-sm flex items-center gap-2', tab === c.id ? 'bg-lime text-[#1F1F1F]' : 'bg-sf')}>{c.label}<span className="min-w-6 h-6 px-1.5 rounded-full bg-black/10 grid place-items-center text-xs">{projects.filter((p) => p.status === c.id).length}</span></button>)}
      </div>
      <div className="lg:hidden flex flex-col gap-3">{projects.filter((p) => p.status === tab).map((p) => <Card key={p.id} p={p} />)}{!projects.filter((p) => p.status === tab).length && <p className="text-mu font-semibold">Nothing here yet.</p>}</div>
      <div className="hidden lg:grid grid-cols-3 gap-4 items-start">
        {COLS.map((c) => (
          <section key={c.id} aria-label={c.label} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { const id = e.dataTransfer.getData('text/project-id'); if (id) updateProject(id, { status: c.id }) }} className="flex flex-col gap-3 rounded-[32px] p-2 min-h-40">
            <h2 className="font-extrabold flex gap-2 px-1">{c.label}<span className="text-mu text-sm">{projects.filter((p) => p.status === c.id).length}</span></h2>
            {projects.filter((p) => p.status === c.id).map((p) => <Card key={p.id} p={p} />)}
          </section>
        ))}
      </div>

      {cur && (
        <section aria-label={`${cur.name} details`} className="rounded-[32px] bg-sf p-6 flex flex-col gap-4">
          <div className="flex items-start gap-3"><h2 className="flex-1 text-2xl font-extrabold tracking-tight">{cur.name}</h2>
            <button onClick={() => { deleteProject(cur.id); setSel(null); push('Project deleted', () => restoreProject(cur.id)) }} aria-label={`Delete ${cur.name}`} className="w-11 h-11 rounded-full bg-sf2 grid place-items-center"><Icon n="trash" size={17} /></button></div>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="flex flex-col gap-1 text-sm font-bold">Status<select value={cur.status} onChange={(e) => updateProject(cur.id, { status: e.target.value as ProjectStatus })} className={field}>{COLS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
            <label className="flex flex-col gap-1 text-sm font-bold">Due date<input type="date" value={cur.dueDate ?? ''} onChange={(e) => updateProject(cur.id, { dueDate: e.target.value || undefined })} className={field} /></label>
            <div className="flex flex-col gap-1 text-sm font-bold">Color<div role="radiogroup" aria-label="Color" className="flex gap-2 h-12 items-center">{COLORS.map((c) => <button key={c} role="radio" aria-checked={cur.color === c} aria-label={c} onClick={() => updateProject(cur.id, { color: c })} className={cn('w-9 h-9 rounded-full', TONE[c], cur.color === c && 'ring-2 ring-offset-2 ring-tx')} />)}</div></div>
          </div>
          <fieldset className="rounded-3xl border-2 border-sf2 p-4 grid gap-3 sm:grid-cols-2"><legend className="px-2 font-extrabold">Freelance details</legend>
            <label className="flex flex-col gap-1 text-sm font-bold">Client<input defaultValue={cur.client} key={cur.id + 'c'} onBlur={(e) => updateProject(cur.id, { client: e.target.value.trim() || undefined })} placeholder="Client name" className={field} /></label>
            <label className="flex flex-col gap-1 text-sm font-bold">Billing<select value={cur.billing ?? 'none'} onChange={(e) => updateProject(cur.id, { billing: e.target.value as Project['billing'] })} className={field}><option value="none">Not billed</option><option value="fixed">Fixed price</option><option value="hourly">Hourly</option></select></label>
            {cur.billing && cur.billing !== 'none' && <>
              <label className="flex flex-col gap-1 text-sm font-bold">{cur.billing === 'hourly' ? `Rate per hour (${cur$})` : `Price (${cur$})`}<input type="number" min={0} step="any" key={cur.id + 'a'} defaultValue={cur.amount ?? ''} onBlur={(e) => updateProject(cur.id, { amount: Number(e.target.value) || undefined })} className={field} /></label>
              {cur.billing === 'hourly' && <label className="flex flex-col gap-1 text-sm font-bold">Hours worked<input type="number" min={0} step="any" key={cur.id + 'h'} defaultValue={cur.hours ?? ''} onBlur={(e) => updateProject(cur.id, { hours: Number(e.target.value) || undefined })} className={field} /></label>}
              <label className="flex flex-col gap-1 text-sm font-bold">Payment<select value={cur.payment ?? 'not_invoiced'} onChange={(e) => { const v = e.target.value as NonNullable<Project['payment']>; updateProject(cur.id, { payment: v, paidAt: v === 'paid' ? Date.now() : undefined }) }} className={field}><option value="not_invoiced">Not invoiced</option><option value="invoiced">Invoiced</option><option value="paid">Paid</option></select></label>
              <p className="self-end font-extrabold text-lg">Total: {money(projectValue(cur), cur$)}</p></>}
          </fieldset>
          <label className="flex flex-col gap-1 text-sm font-bold">Description<textarea defaultValue={cur.description} onBlur={(e) => updateProject(cur.id, { description: e.target.value })} className="rounded-3xl bg-sf2 p-4 font-semibold min-h-20" /></label>
          <div>
            <h3 className="font-extrabold mb-2">Tasks</h3>
            <form onSubmit={async (e) => { e.preventDefault(); if (!tt.trim()) return; await createTask({ title: tt.trim(), projectId: cur.id, status: 'todo' }); setTt('') }} className="flex gap-2 mb-2">
              <label htmlFor="pt" className="sr-only">Add a task to this project</label>
              <input id="pt" value={tt} onChange={(e) => setTt(e.target.value)} placeholder="Add a task to this project" className={field} />
              <button className="h-12 px-5 rounded-full bg-[#232323] text-[#F2F2EE] font-extrabold text-sm">Add</button>
            </form>
            <ul className="flex flex-col gap-2">
              {tasks.filter((t) => t.projectId === cur.id).map((t) => (
                <li key={t.id} className="flex items-center gap-3 bg-sf2 rounded-full pl-2 pr-4 min-h-12">
                  <button onClick={() => setStatus(t.id, t.status === 'done' ? 'todo' : 'done')} aria-pressed={t.status === 'done'} aria-label={`${t.status === 'done' ? 'Reopen' : 'Complete'} ${t.title}`} className={cn('w-8 h-8 rounded-full border-2 border-current grid place-items-center shrink-0 relative before:absolute before:-inset-2 before:content-[""]', t.status === 'done' && 'bg-[#232323] text-lime border-transparent')}>{t.status === 'done' && <Icon n="check" size={14} sw={3} />}</button>
                  <button onClick={() => openTask(t.id)} className={cn('flex-1 text-left font-bold min-h-11', t.status === 'done' && 'line-through opacity-60')}>{t.title}</button>
                  <span className="text-xs font-bold text-mu">{t.dueDate ? friendlyDate(t.dueDate) : ''}</span>
                </li>))}
            </ul>
            {!tasks.some((t) => t.projectId === cur.id) && <p className="text-mu text-sm font-semibold">No tasks yet. You can also link existing tasks from their detail panel.</p>}
          </div>
          {notes.some((n) => n.projectId === cur.id) && <div><h3 className="font-extrabold mb-2">Linked notes</h3><div className="flex gap-2 flex-wrap">{notes.filter((n) => n.projectId === cur.id).map((n) => <span key={n.id} className="px-3 py-1.5 rounded-full bg-sf2 text-sm font-bold">{n.title || 'Untitled'}</span>)}</div></div>}
        </section>
      )}
    </div>
  )
}
