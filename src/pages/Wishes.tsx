import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Wish, type WishStatus } from '../db'
import { addWish, deleteWish, restoreWish, updateWish } from '../db/more'
import { money } from '../lib/freelance'
import { friendlyDate } from '../lib/date'
import { useUI } from '../store/ui'
import { useToast } from '../store/toast'
import { Icon } from '../components/Icon'
import { cn } from '../lib/cn'

const PRI = { high: 0, medium: 1, low: 2 } as const
const TONE = { high: 'bg-lav text-[#1F1F1F]', medium: 'bg-lime text-[#1F1F1F]', low: 'bg-sf' } as const
const field = 'h-12 rounded-full bg-sf2 px-5 font-semibold w-full min-w-0'

export function Wishes() {
  const items = useLiveQuery(() => db.wishes.filter((w) => !w.deletedAt).toArray(), [], [])
  const cur = useUI((s) => s.currency); const push = useToast((s) => s.push)
  const [tab, setTab] = useState<'open' | 'bought'>('open'); const [name, setName] = useState(''); const [price, setPrice] = useState(''); const [open, setOpen] = useState<string | null>(null)
  const wanted = items.filter((w) => w.status !== 'bought').sort((a, b) => PRI[a.priority] - PRI[b.priority] || (a.neededBy ?? '9').localeCompare(b.neededBy ?? '9'))
  const bought = items.filter((w) => w.status === 'bought').sort((a, b) => (b.boughtAt ?? 0) - (a.boughtAt ?? 0))
  const total = wanted.reduce((s, w) => s + (w.price ?? 0), 0)
  const list = tab === 'open' ? wanted : bought
  const add = async (e: React.FormEvent) => { e.preventDefault(); if (!name.trim()) return; const p = Number(price); await addWish(name, p > 0 ? { price: p } : {}); setName(''); setPrice(''); setTab('open') }
  const buy = (w: Wish) => updateWish(w.id, { status: 'bought', boughtAt: Date.now() })
  return (
    <div className="flex flex-col gap-5 max-w-3xl">
      <header><h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Wish list</h1><p className="text-mu font-semibold text-sm">{items.length ? `${wanted.length} to buy · ${money(total, cur)} still wanted` : 'Things you want to buy'}</p></header>
      <form onSubmit={add} className="rounded-[32px] bg-ink text-[#F2F2EE] p-4 flex flex-col gap-3">
        <div className="flex items-center gap-2 bg-white/10 rounded-full pl-4 pr-1.5 h-14">
          <label htmlFor="wn" className="sr-only">Item</label>
          <input id="wn" value={name} onChange={(e) => setName(e.target.value)} placeholder="Add something you want" autoComplete="off" className="flex-1 bg-transparent outline-none font-semibold placeholder:text-[#A8A8A1] min-w-0" />
          <button disabled={!name.trim()} className="h-11 px-5 rounded-full btn-primary font-extrabold text-sm disabled:opacity-40 flex items-center gap-1.5"><Icon n="plus" size={16} sw={2.6} />Add</button>
        </div>
        <div className="flex items-center gap-2"><label htmlFor="wp" className="sr-only">Price</label><input id="wp" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^\d.]/g, ''))} inputMode="decimal" placeholder={`Price in ${cur} (optional)`} className="h-10 w-52 rounded-full bg-white/10 px-4 text-sm font-semibold placeholder:text-[#A8A8A1]" /></div>
      </form>
      <div role="tablist" aria-label="Wish list" className="flex gap-2">
        {([['open', 'To buy', wanted.length], ['bought', 'Bought', bought.length]] as const).map(([id, label, n]) => <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={cn('h-11 px-4 rounded-full font-bold text-sm flex items-center gap-2', tab === id ? 'bg-lime text-[#1F1F1F]' : 'bg-sf')}>{label}<span className="min-w-6 h-6 px-1.5 rounded-full bg-black/10 grid place-items-center text-xs">{n}</span></button>)}
      </div>
      <ul className="flex flex-col gap-3">
        {list.map((w) => { const isOpen = open === w.id; const soon30 = w.status !== 'bought' && Date.now() - w.createdAt < 30 * 86400_000; return (
          <li key={w.id} className={cn('rounded-[28px] p-4 flex flex-col gap-3', w.status === 'bought' ? 'bg-sf' : TONE[w.priority])}>
            <div className="flex items-start gap-3">
              <span className="w-11 h-11 rounded-full bg-[#232323] text-lime grid place-items-center shrink-0"><Icon n="gift" size={18} /></span>
              <button onClick={() => setOpen(isOpen ? null : w.id)} aria-expanded={isOpen} className="flex-1 text-left min-h-11"><div className={cn('font-extrabold text-lg leading-snug', w.status === 'bought' && 'line-through opacity-70')}>{w.name}</div>
                <div className="text-xs font-bold opacity-75">{w.price ? money(w.price, cur) : 'No price'} · {w.status === 'bought' ? `bought ${w.boughtAt ? friendlyDate(new Date(w.boughtAt).toISOString().slice(0, 10)) : ''}` : w.status === 'saving' ? 'saving for it' : `${w.priority} priority`}{w.neededBy ? ` · needed by ${friendlyDate(w.neededBy)}` : ''}</div></button>
              <button onClick={() => { deleteWish(w.id); push(`${w.name} deleted`, () => restoreWish(w.id)) }} aria-label={`Delete ${w.name}`} className="w-11 h-11 grid place-items-center rounded-full btn-icon text-[#B91C1C] dark:text-[#FCA5A5]"><Icon n="trash" size={16} /></button>
            </div>
            <div className="pl-14 flex gap-2 flex-wrap">
              {w.status !== 'bought' && <button onClick={() => buy(w)} className="h-11 px-5 rounded-full bg-[#232323] text-[#F2F2EE] font-extrabold text-sm">Mark as bought</button>}
              {w.status === 'wanted' && <button onClick={() => updateWish(w.id, { status: 'saving' })} className="h-11 px-5 rounded-full bg-white/60 font-extrabold text-sm">Saving for it</button>}
              {w.status === 'saving' && <button onClick={() => updateWish(w.id, { status: 'wanted' })} className="h-11 px-5 rounded-full bg-white/60 font-extrabold text-sm">Not saving</button>}
              {w.status === 'bought' && <button onClick={() => updateWish(w.id, { status: 'wanted', boughtAt: undefined })} className="h-11 px-5 rounded-full bg-sf2 font-extrabold text-sm">Back to wish list</button>}
            </div>
            {soon30 && <p className="pl-14 text-xs font-bold opacity-70">Added less than 30 days ago. Still want it after a month?</p>}
            {isOpen && (
              <div className="pl-14 grid gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1 text-sm font-bold">Price ({cur})<input type="number" min={0} step="any" defaultValue={w.price ?? ''} onBlur={(e) => updateWish(w.id, { price: Number(e.target.value) || undefined })} className={field} /></label>
                <label className="flex flex-col gap-1 text-sm font-bold">Needed by<input type="date" defaultValue={w.neededBy ?? ''} onChange={(e) => updateWish(w.id, { neededBy: e.target.value || undefined })} className={field} /></label>
                <label className="flex flex-col gap-1 text-sm font-bold">Priority<select value={w.priority} onChange={(e) => updateWish(w.id, { priority: e.target.value as Wish['priority'] })} className={field}><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></select></label>
                <label className="flex flex-col gap-1 text-sm font-bold">Link<input defaultValue={w.url} onBlur={(e) => updateWish(w.id, { url: e.target.value.trim() || undefined })} placeholder="https://" className={field} /></label>
                <label className="flex flex-col gap-1 text-sm font-bold sm:col-span-2">Notes<textarea defaultValue={w.notes} onBlur={(e) => updateWish(w.id, { notes: e.target.value })} className="rounded-3xl bg-sf2 text-tx p-4 font-semibold min-h-20" /></label>
                {w.url && /^https?:\/\//.test(w.url) && <a href={w.url} target="_blank" rel="noreferrer noopener" className="sm:col-span-2 text-sm font-extrabold underline min-h-11 flex items-center">Open link</a>}
              </div>)}
          </li>) })}
      </ul>
      {!list.length && <p className="text-mu font-semibold">{tab === 'open' ? 'Nothing on your wish list yet.' : 'Nothing bought yet.'}</p>}
    </div>
  )
}
