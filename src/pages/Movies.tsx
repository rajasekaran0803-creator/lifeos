import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Movie } from '../db'
import { addMovie, deleteMovie, markWatched, moveToWant, restoreMovie, updateMovie } from '../db/lists'
import { useToast } from '../store/toast'
import { Icon } from '../components/Icon'
import { cn } from '../lib/cn'

const Stars = ({ value, onPick, label }: { value?: number; onPick: (n: number) => void; label: string }) => (
  <div role="radiogroup" aria-label={label} className="flex">
    {[1, 2, 3, 4, 5].map((n) => (
      <button key={n} role="radio" aria-checked={value === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => onPick(n)} className="w-11 h-11 grid place-items-center">
        <Icon n="star" size={22} fill={(value ?? 0) >= n ? 'currentColor' : 'none'} />
      </button>
    ))}
  </div>
)

export function Movies() {
  const movies = useLiveQuery(() => db.movies.filter((m) => !m.deletedAt).toArray(), [], [])
  const push = useToast((s) => s.push)
  const [tab, setTab] = useState<'want' | 'watched'>('want')
  const [title, setTitle] = useState(''); const [kind, setKind] = useState<Movie['kind']>('movie'); const [year, setYear] = useState('')
  const [open, setOpen] = useState<string | null>(null); const [pick, setPick] = useState<string | null>(null)
  const want = movies.filter((m) => m.status === 'want').sort((a, b) => b.createdAt - a.createdAt)
  const seen = movies.filter((m) => m.status === 'watched').sort((a, b) => (b.watchedAt ?? 0) - (a.watchedAt ?? 0))
  const list = tab === 'want' ? want : seen

  const add = async (e: React.FormEvent) => { e.preventDefault(); if (!title.trim()) return; const y = Number(year); await addMovie(title, kind, y >= 1888 && y <= 2100 ? y : undefined); setTitle(''); setYear(''); setTab('want') }
  const surprise = () => { if (want.length) { const m = want[Math.floor(Math.random() * want.length)]; setPick(m.id); setTab('want') } }

  return (
    <div className="flex flex-col gap-5 max-w-3xl">
      <header><h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Movies</h1><p className="text-mu font-semibold text-sm">{movies.length ? `${want.length} to watch · ${seen.length} watched` : 'Your list is empty'}</p></header>
      <form onSubmit={add} className="rounded-[32px] bg-ink text-[#F2F2EE] p-4 flex flex-col gap-3">
        <div className="flex items-center gap-2 bg-white/10 rounded-full pl-4 pr-1.5 h-14">
          <label htmlFor="mt" className="sr-only">Title</label>
          <input id="mt" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add a movie or series" autoComplete="off" className="flex-1 bg-transparent outline-none font-semibold placeholder:text-[#A8A8A1] min-w-0" />
          <button disabled={!title.trim()} className="h-11 px-5 rounded-full btn-primary font-extrabold text-sm disabled:opacity-40 flex items-center gap-1.5"><Icon n="plus" size={16} sw={2.6} />Add</button>
        </div>
        <div className="flex gap-2 items-center flex-wrap">
          <div role="radiogroup" aria-label="Type" className="flex gap-2">
            {(['movie', 'series'] as const).map((k) => <button type="button" key={k} role="radio" aria-checked={kind === k} onClick={() => setKind(k)} className={cn('h-10 px-4 rounded-full text-xs font-extrabold capitalize', kind === k ? 'bg-lav text-[#1F1F1F]' : 'bg-white/10')}>{k}</button>)}
          </div>
          <label className="sr-only" htmlFor="my">Year (optional)</label>
          <input id="my" value={year} onChange={(e) => setYear(e.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" placeholder="Year (optional)" className="h-10 w-36 rounded-full bg-white/10 px-4 text-sm font-semibold placeholder:text-[#A8A8A1]" />
        </div>
      </form>

      <div className="flex gap-2 items-center flex-wrap">
        <div role="tablist" aria-label="Movie list" className="flex gap-2">
          {([['want', 'To watch', want.length], ['watched', 'Watched', seen.length]] as const).map(([id, label, n]) => (
            <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={cn('h-11 px-4 rounded-full font-bold text-sm flex items-center gap-2', tab === id ? 'bg-lime text-[#1F1F1F]' : 'bg-sf')}>{label}<span className="min-w-6 h-6 px-1.5 rounded-full bg-black/10 grid place-items-center text-xs">{n}</span></button>
          ))}
        </div>
        {tab === 'want' && want.length > 1 && <button onClick={surprise} className="h-11 px-5 rounded-full bg-[#232323] text-[#F2F2EE] font-extrabold text-sm ml-auto">Pick one for me</button>}
      </div>

      <ul className="flex flex-col gap-3">
        {list.map((m) => {
          const isOpen = open === m.id
          return (
            <li key={m.id} className={cn('rounded-[28px] p-4 flex flex-col gap-3', pick === m.id ? 'bg-lime text-[#1F1F1F] ring-4 ring-[#232323]' : m.status === 'watched' ? 'bg-lav text-[#1F1F1F]' : 'bg-sf')}>
              <div className="flex items-start gap-3">
                <span className="w-11 h-11 rounded-full bg-[#232323] text-lime grid place-items-center shrink-0"><Icon n="film" size={18} /></span>
                <button onClick={() => setOpen(isOpen ? null : m.id)} aria-expanded={isOpen} className="flex-1 text-left min-h-11"><div className="font-extrabold text-lg leading-snug">{m.title}</div><div className="text-xs font-bold opacity-70 capitalize">{m.kind}{m.year ? ` · ${m.year}` : ''}{m.watchedAt ? ` · watched ${new Date(m.watchedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}</div></button>
                <button onClick={() => { deleteMovie(m.id); push(`${m.title} deleted`, () => restoreMovie(m.id)) }} aria-label={`Delete ${m.title}`} className="w-11 h-11 grid place-items-center rounded-full btn-icon text-[#B91C1C] dark:text-[#FCA5A5]"><Icon n="trash" size={16} /></button>
              </div>
              {m.status === 'watched' ? (
                <div className="flex items-center gap-2 flex-wrap pl-14"><Stars label={`Rating for ${m.title}`} value={m.rating} onPick={(n) => updateMovie(m.id, { rating: n })} />
                  <button onClick={() => moveToWant(m.id)} className="h-10 px-4 rounded-full bg-white/60 font-extrabold text-xs">Back to to-watch</button></div>
              ) : (
                <div className="pl-14"><button onClick={() => { markWatched(m.id); setOpen(m.id); setTab('watched') }} className="h-11 px-5 rounded-full bg-[#232323] text-[#F2F2EE] font-extrabold text-sm">Mark as watched</button></div>
              )}
              {isOpen && <label className="flex flex-col gap-1 text-sm font-bold pl-14">Notes<textarea defaultValue={m.notes} onBlur={(e) => updateMovie(m.id, { notes: e.target.value })} placeholder="Who recommended it, what you thought" className="rounded-3xl bg-white/60 text-[#1F1F1F] p-4 font-semibold min-h-24" /></label>}
            </li>
          )
        })}
      </ul>
      {!list.length && <p className="text-mu font-semibold">{tab === 'want' ? 'Nothing to watch yet. Add a title above.' : 'Nothing watched yet. Mark a title as watched to rate it.'}</p>}
    </div>
  )
}
