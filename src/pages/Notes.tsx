import { useEffect, useMemo, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Note } from '../db'
import { createNote, deleteNote, restoreNote, saveNoteText, updateNote } from '../db/modules'
import { renderMarkdown, toggleCheckbox, wikiLinks } from '../lib/markdown'
import { useToast } from '../store/toast'
import { Icon } from '../components/Icon'
import { cn } from '../lib/cn'

type Filter = { kind: 'all' } | { kind: 'pinned' } | { kind: 'fav' } | { kind: 'folder'; name: string } | { kind: 'tag'; name: string }
const field = 'h-11 rounded-full bg-sf2 px-4 font-semibold min-w-0'
const fmt = (t: number) => new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

export function Notes() {
  const all = useLiveQuery(() => db.notes.filter((n) => !n.deletedAt).toArray(), [], [])
  const projects = useLiveQuery(() => db.projects.filter((p) => !p.deletedAt).toArray(), [], [])
  const push = useToast((s) => s.push)
  const [filter, setFilter] = useState<Filter>({ kind: 'all' }); const [q, setQ] = useState(''); const [id, setId] = useState<string | null>(null)
  const folders = useMemo(() => [...new Set(all.map((n) => n.folder).filter(Boolean) as string[])].sort(), [all])
  const tags = useMemo(() => [...new Set(all.flatMap((n) => n.tags))].sort(), [all])
  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    return all.filter((n) => filter.kind === 'all' || (filter.kind === 'pinned' && n.pinned) || (filter.kind === 'fav' && n.favorite) || (filter.kind === 'folder' && n.folder === filter.name) || (filter.kind === 'tag' && n.tags.includes(filter.name)))
      .filter((n) => !s || (n.title + ' ' + n.body + ' ' + n.tags.join(' ')).toLowerCase().includes(s))
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt)
  }, [all, filter, q])
  const cur = all.find((n) => n.id === id)
  const newNote = async () => { const n = await createNote({ folder: filter.kind === 'folder' ? filter.name : undefined, tags: filter.kind === 'tag' ? [filter.name] : [], pinned: filter.kind === 'pinned', favorite: filter.kind === 'fav' }); setId(n.id) }
  const openByTitle = async (title: string) => {
    const hit = all.find((n) => n.title.trim().toLowerCase() === title.toLowerCase())
    if (hit) setId(hit.id); else setId((await createNote({ title })).id)
  }
  const FilterBtn = ({ f, label, n }: { f: Filter; label: string; n?: number }) => {
    const on = JSON.stringify(filter) === JSON.stringify(f)
    return <button onClick={() => { setFilter(f); setId(null) }} aria-pressed={on} className={cn('flex items-center gap-2 h-11 px-4 rounded-full font-bold text-sm whitespace-nowrap', on ? 'bg-lime text-[#1F1F1F]' : 'bg-sf2')}>{label}{n !== undefined && <span className="text-xs opacity-70">{n}</span>}</button>
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-center gap-3 flex-wrap"><h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mr-auto">Notes</h1>
        <button onClick={newNote} className="h-12 px-5 rounded-full bg-[#232323] text-[#F2F2EE] font-extrabold text-sm flex items-center gap-2"><Icon n="plus" size={16} sw={2.6} />New note</button></header>
      <div className="grid gap-4 lg:grid-cols-[200px_280px_minmax(0,1fr)] items-start">
        <section aria-label="Folders and tags" className={cn('rounded-[32px] bg-sf p-3 flex lg:flex-col gap-2 overflow-x-auto', cur && 'hidden lg:flex')}>
          <FilterBtn f={{ kind: 'all' }} label="All notes" n={all.length} />
          <FilterBtn f={{ kind: 'pinned' }} label="Pinned" n={all.filter((n) => n.pinned).length} />
          <FilterBtn f={{ kind: 'fav' }} label="Favorites" n={all.filter((n) => n.favorite).length} />
          {folders.length > 0 && <p className="hidden lg:block text-xs font-extrabold text-mu px-3 pt-2">FOLDERS</p>}
          {folders.map((f) => <FilterBtn key={f} f={{ kind: 'folder', name: f }} label={f} n={all.filter((n) => n.folder === f).length} />)}
          {tags.length > 0 && <p className="hidden lg:block text-xs font-extrabold text-mu px-3 pt-2">TAGS</p>}
          {tags.map((t) => <FilterBtn key={t} f={{ kind: 'tag', name: t }} label={`#${t}`} />)}
        </section>
        <section aria-label="Note list" className={cn('rounded-[32px] bg-sf p-3 flex flex-col gap-2', cur && 'hidden lg:flex')}>
          <label className="sr-only" htmlFor="ns">Search notes</label>
          <div className="flex items-center gap-2 h-11 rounded-full bg-sf2 px-4"><Icon n="search" size={16} /><input id="ns" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search notes" className="flex-1 bg-transparent outline-none font-semibold min-w-0" /></div>
          {list.map((n) => (
            <button key={n.id} onClick={() => setId(n.id)} aria-current={n.id === id} className={cn('text-left rounded-[24px] px-4 py-3 flex flex-col gap-0.5', n.id === id ? 'bg-lav text-[#1F1F1F]' : n.pinned ? 'bg-lime text-[#1F1F1F]' : 'bg-sf2')}>
              <span className="font-extrabold flex gap-2"><span className="flex-1 truncate">{n.title || 'Untitled'}</span>{n.pinned && <Icon n="pin" size={14} />}{n.favorite && <Icon n="star" size={14} fill="currentColor" />}</span>
              <span className="text-xs font-semibold opacity-75 line-clamp-2">{n.body.replace(/[#*`>\-\[\]]/g, '').trim() || 'Empty note'}</span>
              <span className="text-[11px] font-bold opacity-60">{fmt(n.updatedAt)}</span>
            </button>))}
          {!list.length && <p className="text-mu font-semibold p-3">{all.length ? 'No notes match.' : 'No notes yet. Tap New note.'}</p>}
        </section>
        <div className={cn(!cur && 'hidden lg:block')}>
          {cur ? <Editor key={cur.id} note={cur} all={all} projects={projects} folders={folders} onBack={() => setId(null)} onOpenTitle={openByTitle} onOpenId={setId}
            onDelete={() => { deleteNote(cur.id); setId(null); push('Note deleted', () => restoreNote(cur.id)) }} />
            : <div className="rounded-[32px] bg-sf p-8 text-mu font-semibold">Select a note, or create a new one. Use [[Note title]] to link notes together and "- [ ]" for checklists.</div>}
        </div>
      </div>
    </div>
  )
}

function Editor({ note, all, projects, folders, onBack, onOpenTitle, onOpenId, onDelete }: { note: Note; all: Note[]; projects: { id: string; name: string }[]; folders: string[]; onBack: () => void; onOpenTitle: (t: string) => void; onOpenId: (id: string) => void; onDelete: () => void }) {
  const [title, setTitle] = useState(note.title); const [body, setBody] = useState(note.body)
  const [mode, setMode] = useState<'write' | 'read'>(note.body ? 'read' : 'write'); const [history, setHistory] = useState(false); const [saved, setSaved] = useState(true)
  const ta = useRef<HTMLTextAreaElement>(null); const dirty = useRef(false)
  useEffect(() => { if (!dirty.current) return; setSaved(false); const t = setTimeout(async () => { await saveNoteText(note.id, title, body); dirty.current = false; setSaved(true) }, 600); return () => clearTimeout(t) }, [title, body, note.id])
  useEffect(() => () => { if (dirty.current) saveNoteText(note.id, title, body) }, []) // flush on leave
  const edit = (t: string, b: string) => { dirty.current = true; setTitle(t); setBody(b) }
  const wrap = (before: string, after = before, placeholder = 'text') => {
    const el = ta.current; if (!el) return; const s = el.selectionStart, e = el.selectionEnd, sel = body.slice(s, e) || placeholder
    edit(title, body.slice(0, s) + before + sel + after + body.slice(e)); setMode('write')
  }
  const linePrefix = (p: string) => { const el = ta.current; const s = el?.selectionStart ?? body.length; const ls = body.lastIndexOf('\n', s - 1) + 1; edit(title, body.slice(0, ls) + p + body.slice(ls)); setMode('write') }
  const backlinks = all.filter((n) => n.id !== note.id && note.title.trim() && wikiLinks(n.body).some((t) => t.toLowerCase() === note.title.trim().toLowerCase()))
  const tb = 'w-11 h-11 rounded-full bg-sf2 grid place-items-center font-extrabold text-sm'
  return (
    <article className="rounded-[32px] bg-sf p-5 flex flex-col gap-3" aria-label="Note editor">
      <div className="flex items-center gap-2 flex-wrap">
        <button onClick={onBack} className="lg:hidden h-11 px-4 rounded-full bg-sf2 font-extrabold text-sm">Back</button>
        <button className={tb} aria-label="Bold" onClick={() => wrap('**')}>B</button>
        <button className={tb} aria-label="Heading" onClick={() => linePrefix('## ')}>H</button>
        <button className={tb} aria-label="Checklist" onClick={() => linePrefix('- [ ] ')}><Icon n="check" size={17} /></button>
        <button className={tb} aria-label="Bullet list" onClick={() => linePrefix('- ')}>•</button>
        <button className={tb} aria-label="Code block" onClick={() => wrap('```\n', '\n```', 'code')}>{'</>'}</button>
        <button className={tb} aria-label="Link to a note" onClick={() => wrap('[[', ']]', 'Note title')}>[[ ]]</button>
        <span className="flex-1" />
        <span className="text-xs font-bold text-mu" aria-live="polite">{saved ? 'Saved' : 'Saving…'}</span>
        <div role="tablist" aria-label="Mode" className="flex gap-1">{(['write', 'read'] as const).map((m) => <button key={m} role="tab" aria-selected={mode === m} onClick={() => setMode(m)} className={cn('h-11 px-4 rounded-full text-sm font-bold capitalize', mode === m ? 'bg-lime text-[#1F1F1F]' : 'bg-sf2')}>{m}</button>)}</div>
        <button onClick={() => setHistory(!history)} aria-pressed={history} aria-label="Version history" className={cn(tb, history && 'bg-lav')}><Icon n="history" size={17} /></button>
        <button onClick={() => updateNote(note.id, { pinned: !note.pinned })} aria-pressed={note.pinned} aria-label={note.pinned ? 'Unpin' : 'Pin'} className={cn(tb, note.pinned && 'bg-lime')}><Icon n="pin" size={17} /></button>
        <button onClick={() => updateNote(note.id, { favorite: !note.favorite })} aria-pressed={note.favorite} aria-label={note.favorite ? 'Remove favorite' : 'Favorite'} className={cn(tb, note.favorite && 'bg-lime')}><Icon n="star" size={17} fill={note.favorite ? 'currentColor' : 'none'} /></button>
        <button onClick={onDelete} aria-label="Delete note" className={tb}><Icon n="trash" size={17} /></button>
      </div>
      <label className="sr-only" htmlFor="nt">Title</label>
      <input id="nt" value={title} onChange={(e) => edit(e.target.value, body)} placeholder="Title" className="text-3xl font-extrabold tracking-tight bg-transparent outline-none min-w-0" />
      <div className="grid gap-2 sm:grid-cols-3">
        <label className="flex flex-col gap-1 text-xs font-bold">Folder<input list="folders" defaultValue={note.folder} onBlur={(e) => updateNote(note.id, { folder: e.target.value.trim() || undefined })} className={field} placeholder="None" /><datalist id="folders">{folders.map((f) => <option key={f} value={f} />)}</datalist></label>
        <label className="flex flex-col gap-1 text-xs font-bold">Tags (comma separated)<input defaultValue={note.tags.join(', ')} onBlur={(e) => updateNote(note.id, { tags: e.target.value.split(',').map((t) => t.trim().toLowerCase().replace(/^#/, '')).filter(Boolean) })} className={field} /></label>
        <label className="flex flex-col gap-1 text-xs font-bold">Project<select value={note.projectId ?? ''} onChange={(e) => updateNote(note.id, { projectId: e.target.value || undefined })} className={field}><option value="">None</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      </div>
      {mode === 'write'
        ? <><label className="sr-only" htmlFor="nb">Note body</label><textarea id="nb" ref={ta} value={body} onChange={(e) => edit(title, e.target.value)} placeholder="Write here. Markdown works: # heading, **bold**, - [ ] checklist, [[link to a note]]" className="rounded-3xl bg-sf2 p-4 font-medium min-h-[360px] leading-relaxed" /></>
        : <div className="min-h-[200px] px-1">{body.trim() ? renderMarkdown(body, { onToggle: (l) => edit(title, toggleCheckbox(body, l)), onWiki: onOpenTitle, wikiExists: (t) => all.some((n) => n.title.trim().toLowerCase() === t.toLowerCase()) }) : <p className="text-mu font-semibold">Empty note. Switch to Write to start.</p>}</div>}
      {backlinks.length > 0 && <div><p className="text-xs font-extrabold text-mu mb-1">LINKED FROM</p><div className="flex gap-2 flex-wrap">{backlinks.map((n) => <button key={n.id} onClick={() => onOpenId(n.id)} className="px-3 min-h-11 rounded-full bg-sf2 text-sm font-bold">{n.title || 'Untitled'}</button>)}</div></div>}
      {history && (
        <div className="rounded-3xl bg-sf2 p-4 flex flex-col gap-2"><p className="font-extrabold">Version history</p>
          {!note.versions.length && <p className="text-sm text-mu font-semibold">Older versions appear here as you keep editing (one snapshot at most every 5 minutes).</p>}
          {[...note.versions].reverse().map((v) => (
            <div key={v.at} className="flex items-center gap-3 bg-sf rounded-full pl-4 pr-2 min-h-12"><span className="flex-1 text-sm font-bold truncate">{fmt(v.at)} · {v.body.slice(0, 40).replace(/\n/g, ' ') || v.title || 'Empty'}</span>
              <button onClick={async () => { await saveNoteText(note.id, v.title, v.body, Date.now(), true); setTitle(v.title); setBody(v.body); dirty.current = false }} className="h-10 px-4 rounded-full bg-[#232323] text-[#F2F2EE] font-extrabold text-xs">Restore</button></div>))}
        </div>)}
    </article>
  )
}
