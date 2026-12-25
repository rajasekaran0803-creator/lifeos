import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type GroceryItem } from '../db'
import { addGrocery, clearChecked, deleteGrocery, restoreGrocery, toggleGrocery } from '../db/lists'
import { AISLES, parseGroceryInput } from '../lib/grocery'
import { useToast } from '../store/toast'
import { Icon } from '../components/Icon'
import { cn } from '../lib/cn'

export function Grocery() {
  const items = useLiveQuery(() => db.groceryItems.filter((g) => !g.deletedAt).toArray(), [], [])
  const push = useToast((s) => s.push)
  const [text, setText] = useState(''); const [aisle, setAisle] = useState<string>(AISLES[0])
  const left = items.filter((g) => !g.checked), basket = items.filter((g) => g.checked)

  const add = async (e: React.FormEvent) => {
    e.preventDefault()
    const p = parseGroceryInput(text); if (!p.name) return
    await addGrocery(p.name, aisle, p.qty); setText('')
  }
  const clear = async () => { const ids = await clearChecked(); if (ids.length) push(`${ids.length} item${ids.length > 1 ? 's' : ''} cleared`, () => ids.forEach(restoreGrocery)) }
  const row = (g: GroceryItem) => (
    <li key={g.id} className={cn('flex items-center gap-3 rounded-full pl-2 pr-2 min-h-14', g.checked ? 'bg-sf2 text-mu' : 'bg-sf2')}>
      <button onClick={() => toggleGrocery(g)} aria-pressed={g.checked} aria-label={`${g.checked ? 'Put back' : 'Got'} ${g.name}`}
        className={cn('w-10 h-10 rounded-full grid place-items-center border-2 border-current shrink-0', g.checked && 'bg-[#232323] text-lime border-transparent')}>{g.checked && <Icon n="check" size={17} sw={3} />}</button>
      <span className={cn('flex-1 font-extrabold', g.checked && 'line-through')}>{g.name}</span>
      {g.qty && <span className="px-3 py-1 rounded-full bg-lime text-[#1F1F1F] text-xs font-extrabold">{g.qty}</span>}
      <button onClick={() => { deleteGrocery(g.id); push(`${g.name} removed`, () => restoreGrocery(g.id)) }} aria-label={`Remove ${g.name}`} className="w-11 h-11 grid place-items-center rounded-full btn-icon text-[#B91C1C] dark:text-[#FCA5A5]"><Icon n="trash" size={16} /></button>
    </li>
  )
  return (
    <div className="flex flex-col gap-5 max-w-3xl">
      <header><h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Grocery</h1><p className="text-mu font-semibold text-sm">{items.length ? `${left.length} to get · ${basket.length} in the basket` : 'Your list is empty'}</p></header>
      <form onSubmit={add} className="rounded-[32px] bg-ink text-[#F2F2EE] p-4 flex flex-col gap-3">
        <div className="flex items-center gap-2 bg-white/10 rounded-full pl-4 pr-1.5 h-14">
          <label htmlFor="gi" className="sr-only">Add a grocery item</label>
          <input id="gi" value={text} onChange={(e) => setText(e.target.value)} placeholder="Add an item, e.g. 2 kg rice" autoComplete="off" className="flex-1 bg-transparent outline-none font-semibold placeholder:text-[#A8A8A1] min-w-0" />
          <button disabled={!text.trim()} className="h-11 px-5 rounded-full btn-primary font-extrabold text-sm disabled:opacity-40 flex items-center gap-1.5"><Icon n="plus" size={16} sw={2.6} />Add</button>
        </div>
        <div role="radiogroup" aria-label="Aisle" className="flex gap-2 flex-wrap">
          {AISLES.map((a) => <button type="button" key={a} role="radio" aria-checked={aisle === a} onClick={() => setAisle(a)} className={cn('h-10 px-4 rounded-full text-xs font-extrabold', aisle === a ? 'bg-lav text-[#1F1F1F]' : 'bg-white/10')}>{a}</button>)}
        </div>
      </form>
      {AISLES.map((a) => { const g = left.filter((x) => x.category === a); return g.length ? (
        <section key={a} aria-label={a} className="rounded-[32px] bg-sf p-5 flex flex-col gap-2"><h2 className="font-extrabold">{a} <span className="text-mu text-sm">{g.length}</span></h2><ul className="flex flex-col gap-2">{g.map(row)}</ul></section>) : null })}
      {basket.length > 0 && (
        <section aria-label="In the basket" className="rounded-[32px] bg-sf p-5 flex flex-col gap-2">
          <div className="flex items-center justify-between"><h2 className="font-extrabold">In the basket <span className="text-mu text-sm">{basket.length}</span></h2>
            <button onClick={clear} className="h-11 px-5 rounded-full bg-[#232323] text-[#F2F2EE] font-extrabold text-sm">Clear bought</button></div>
          <ul className="flex flex-col gap-2">{basket.map(row)}</ul>
        </section>
      )}
      {!items.length && <p className="text-mu font-semibold">Type an item above. Start with a number to set a quantity, like "6 eggs".</p>}
    </div>
  )
}
