import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'

export function Insights() {
  const tasks = useLiveQuery(() => db.tasks.filter((t) => !t.deletedAt).toArray(), [], [])
  const done = tasks.filter((t) => t.status === 'done').length
  const open = tasks.length - done
  const rate = tasks.length ? Math.round((done / tasks.length) * 100) : 0
  const today = new Date().toISOString().slice(0, 10)
  const overdue = tasks.filter((t) => t.status !== 'done' && t.dueDate && t.dueDate < today).length
  const K = ({ l, v, c, s }: { l: string; v: string | number; c: string; s: string }) => (
    <div className={`rounded-[32px] p-5 ${c}`}><p className="text-sm font-extrabold">{l}</p><p className="text-3xl sm:text-4xl font-extrabold tracking-tight">{v}</p><p className="text-xs font-semibold opacity-80">{s}</p></div>
  )
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Insights</h1>
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <K l="Completion rate" v={`${rate}%`} c="bg-lime text-[#1F1F1F]" s={`${done} of ${tasks.length} tasks done`} />
        <K l="Open tasks" v={open} c="bg-lav text-[#1F1F1F]" s="not done yet" />
        <K l="Done" v={done} c="bg-[#232323] text-[#F2F2EE]" s="all time" />
        <K l="Overdue now" v={overdue} c="bg-sf" s="open and past due date" />
      </div>
      <p className="text-mu font-semibold">Charts, focus time and habit stats arrive with their modules in later phases.</p>
    </div>
  )
}
