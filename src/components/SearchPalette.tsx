import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import { useSel } from '../store/selection'
import { Icon } from './Icon'

const PAGES = [['Dashboard', '/'], ['Tasks', '/tasks'], ['Calendar', '/calendar'], ['Habits', '/habits'], ['Goals', '/goals'], ['Insights', '/insights'], ['Settings', '/settings']] as const

export function SearchPalette() {
  const { searchOpen, setSearch, open } = useSel()
  const nav = useNavigate()
  const [q, setQ] = useState(''); const [i, setI] = useState(0)
  const ref = useRef<HTMLInputElement>(null)
  const tasks = useLiveQuery(() => db.tasks.filter((t) => !t.deletedAt).toArray(), [], [])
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
    return [...ts, ...pages]
  }, [q, tasks, nav, open])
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
