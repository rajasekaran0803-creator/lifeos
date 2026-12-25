import { Link } from 'react-router-dom'
import { Icon } from '../components/Icon'
const ITEMS = [['/goals', 'Goals', 'target', 'Milestones and progress'], ['/insights', 'Insights', 'chart', 'Completion and overdue'], ['/settings', 'Settings', 'settings', 'Theme, account, backup']] as const
export function More() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-4xl font-extrabold tracking-tight">More</h1>
      {ITEMS.map(([to, label, icon, sub]) => (
        <Link key={to} to={to} className="rounded-[28px] bg-sf p-5 flex items-center gap-4 min-h-20">
          <span className="w-12 h-12 rounded-full bg-lime text-[#1F1F1F] grid place-items-center"><Icon n={icon} /></span>
          <span className="flex-1"><b className="block text-lg">{label}</b><span className="text-sm text-mu font-semibold">{sub}</span></span>
          <Icon n="arrow" size={18} />
        </Link>
      ))}
    </div>
  )
}
