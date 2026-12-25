import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import { useSel } from '../store/selection'
import { Icon } from './Icon'

const PAGES = [['Dashboard', '/'], ['Tasks', '/tasks'], ['Calendar', '/calendar'], ['Habits', '/habits'], ['Goals', '/goals'], ['Projects', '/projects'], ['Notes', '/notes'], ['Journal', '/journal'], ['Grocery', '/grocery'], ['Movies', '/movies'], ['Good things', '/good'], ['Workouts', '/workouts'], ['Learning', '/learning'], ['Wish list', '/wishes'], ['Expenses', '/expenses'], ['Weekly review', '/review'], ['Insights', '/insights'], ['Settings', '/settings']] as const

export function SearchPalette() {
  const { searchOpen, setSearch, open } = useSel()
  const nav = useNavigate()
  const [q, setQ] = useState(''); const [i, setI] = useState(0)
  const ref = useRef<HTMLInputElement>(null)
  const tasks = useLiveQuery(() => db.tasks.filter((t) => !t.deletedAt).toArray(), [], [])
  const movies = useLiveQuery(() => db.movies.filter((m) => !m.deletedAt).toArray(), [], [])
  const notesAll = useLiveQuery(() => db.notes.filter((n) => !n.deletedAt).toArray(), [], [])
  const projectsAll = useLiveQuery(() => db.projects.filter((p) => !p.deletedAt).toArray(), [], [])
  const goodAll = useLiveQuery(() => db.goodThings.filter((g) => !g.deletedAt).toArray(), [], [])
  const learnAll = useLiveQuery(() => db.learning.filter((g) => !g.deletedAt).toArray(), [], [])
  const wishAll = useLiveQuery(() => db.wishes.filter((g) => !g.deletedAt).toArray(), [], [])
  const workAll = useLiveQuery(() => db.workouts.filter((g) => !g.deletedAt).toArray(), [], [])
  const expAll = useLiveQuery(() => db.expenses.filter((g) => !g.deletedAt).toArray(), [], [])
  const journalAll = useLiveQuery(() => db.journal.filter((e) => !e.deletedAt).toArray(), [], [])
  const groceries = useLiveQuery(() => db.groceryItems.filter((g) => !g.deletedAt).toArray(), [], [])
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearch(!useSel.getState().searchOpen) }
      if (e.key === 'Escape') setSearch(false)
    }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [setSearch])
  useEffect(() => { if (searchOpen) { setQ(''); setI(0); setTimeout(() => ref.current?.focus(), 0) } }, [searchOpen])
  const items = useMemo(() => {
    const n = q.trim().toLowerCase()
    const pages = PAGES.filter(([l]) => !n || l.toLowerCase().includes(n)).map(([l, to]) => ({ key: to, label: `Go to ${l}`, run: () => nav(to) }))
    const ts = n ? tasks.filter((t) => (t.title + ' ' + (t.notes ?? '') + ' ' + t.tags.join(' ')).toLowerCase().includes(n)).slice(0, 8)
      .map((t) => ({ key: t.id, label: t.title, run: () => open(t.id) })) : []
    const ms = n ? movies.filter((m) => m.title.toLowerCase().includes(n)).slice(0, 5).map((m) => ({ key: m.id, label: `Movie: ${m.title}`, run: () => nav('/movies') })) : []
    const gs = n ? groceries.filter((g) => g.name.toLowerCase().includes(n)).slice(0, 5).map((g) => ({ key: g.id, label: `Grocery: ${g.name}`, run: () => nav('/grocery') })) : []
    const ns = n ? notesAll.filter((x) => (x.title + ' ' + x.body).toLowerCase().includes(n)).slice(0, 5).map((x) => ({ key: x.id, label: `Note: ${x.title || 'Untitled'}`, run: () => nav('/notes') })) : []
    const ps = n ? projectsAll.filter((x) => x.name.toLowerCase().includes(n)).slice(0, 5).map((x) => ({ key: x.id, label: `Project: ${x.name}`, run: () => nav('/projects') })) : []
    const js = n ? journalAll.filter((x) => x.body.toLowerCase().includes(n)).slice(0, 3).map((x) => ({ key: x.id, label: `Journal: ${x.date}`, run: () => nav('/journal') })) : []
    const gd = n ? goodAll.filter((x) => x.text.toLowerCase().includes(n)).slice(0, 4).map((x) => ({ key: x.id, label: `Good thing: ${x.text}`, run: () => nav('/good') })) : []
    const ls = n ? learnAll.filter((x) => (x.title + ' ' + (x.provider ?? '')).toLowerCase().includes(n)).slice(0, 4).map((x) => ({ key: x.id, label: `Learning: ${x.title}`, run: () => nav('/learning') })) : []
    const ws = n ? wishAll.filter((x) => x.name.toLowerCase().includes(n)).slice(0, 4).map((x) => ({ key: x.id, label: `Wish: ${x.name}`, run: () => nav('/wishes') })) : []
    const wo = n ? workAll.filter((x) => (x.title + ' ' + x.exercises.map((e) => e.name).join(' ')).toLowerCase().includes(n)).slice(0, 4).map((x) => ({ key: x.id, label: `Workout: ${x.title || x.date}`, run: () => nav('/workouts') })) : []
    const ex = n ? expAll.filter((x) => ((x.note ?? '') + ' ' + x.category).toLowerCase().includes(n)).slice(0, 4).map((x) => ({ key: x.id, label: `Expense: ${x.note || x.category} (${x.amount})`, run: () => nav('/expenses') })) : []
    return [...ts, ...ps, ...ns, ...js, ...ex, ...wo, ...ls, ...ws, ...gd, ...ms, ...gs, ...pages]
  }, [q, tasks, movies, groceries, notesAll, projectsAll, journalAll, goodAll, workAll, expAll, learnAll, wishAll, nav, open])
  if (!searchOpen) return null
  const go = (idx: number) => { items[idx]?.run(); setSearch(false) }
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-start justify-center pt-24 px-4" onClick={() => setSearch(false)}>
      <div role="dialog" aria-modal="true" aria-label="Search" onClick={(e) => e.stopPropagation()} className="w-full max-w-xl bg-sf rounded-[32px] p-3 shadow-2xl">
        <div className="flex items-center gap-3 px-4 h-14 rounded-full bg-sf2">
          <Icon n="search" size={18} />
          <input ref={ref} value={q} onChange={(e) => { setQ(e.target.value); setI(0) }} aria-label="Search tasks and pages" placeholder="Search tasks or jump to a page"
            onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setI((i + 1) % Math.max(1, items.length)) } if (e.key === 'ArrowUp') { e.preventDefault(); setI((i - 1 + items.length) % Math.max(1, items.length)) } if (e.key === 'Enter') go(i) }}
            className="flex-1 bg-transparent outline-none font-semibold" />
        </div>
        <ul className="mt-2 max-h-80 overflow-y-auto" role="listbox">
          {items.map((it, idx) => (
            <li key={it.key} role="option" aria-selected={idx === i}>
              <button onClick={() => go(idx)} onMouseEnter={() => setI(idx)} className={`w-full text-left h-12 px-5 rounded-full font-bold text-sm ${idx === i ? 'bg-lime text-[#1F1F1F]' : ''}`}>{it.label}</button>
            </li>
          ))}
          {!items.length && <li className="px-5 py-4 text-mu font-semibold">No results.</li>}
        </ul>
      </div>
    </div>
  )
}
