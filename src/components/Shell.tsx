import { NavLink, Outlet } from 'react-router-dom'
import { Logo } from './Logo'
import { TimerChip } from './TimerChip'
import { Icon } from './Icon'
import { cn } from '../lib/cn'
import { useSel } from '../store/selection'
import { SyncChip } from './SyncChip'
import { BackupBanner } from './BackupBanner'
import { useOnline } from '../lib/useOnline'

export const NAV_GROUPS = [
  { title: 'Plan', items: [
    { to: '/', label: 'Dashboard', icon: 'home', end: true, m: true },
    { to: '/tasks', label: 'Tasks', icon: 'tasks', m: true },
    { to: '/calendar', label: 'Calendar', icon: 'cal', m: true },
    { to: '/review', label: 'Weekly review', icon: 'review', m: false }] },
  { title: 'Grow', items: [
    { to: '/habits', label: 'Habits', icon: 'flame', m: true },
    { to: '/thoughts', label: 'Thoughts', icon: 'bulb', m: false },
    { to: '/timer', label: 'Timer & alarms', icon: 'timer', m: false },
    { to: '/goals', label: 'Goals', icon: 'target', m: false },
    { to: '/workouts', label: 'Workouts', icon: 'dumbbell', m: false },
    { to: '/learning', label: 'Learning', icon: 'learn', m: false }] },
  { title: 'Work', items: [
    { to: '/projects', label: 'Projects', icon: 'folder', m: false },
    { to: '/notes', label: 'Notes', icon: 'note', m: false }] },
  { title: 'Life', items: [
    { to: '/journal', label: 'Journal', icon: 'book', m: false },
    { to: '/good', label: 'Good things', icon: 'spark', m: false },
    { to: '/movies', label: 'Movies', icon: 'film', m: false },
    { to: '/grocery', label: 'Grocery', icon: 'cart', m: false },
    { to: '/expenses', label: 'Expenses', icon: 'wallet', m: false },
    { to: '/wishes', label: 'Wish list', icon: 'gift', m: false },
    { to: '/insights', label: 'Insights', icon: 'chart', m: false }] }
]
const NAV = NAV_GROUPS.flatMap((g) => g.items)

export function Shell() {
  const online = useOnline()
  const setSearch = useSel((s) => s.setSearch)
  return (
    <div className="min-h-full lg:flex">
      {/* Desktop rail */}
      <aside className="hidden lg:flex flex-col fixed left-4 top-4 bottom-4 w-60 rounded-[36px] bg-ink text-[#F2F2EE] p-4 gap-0.5 overflow-y-auto" aria-label="Main">
        <div className="flex items-center gap-3 px-2 py-3 mb-2 font-extrabold text-xl">
          <Logo size={40} check="#F2F2EE" />LifeOS
        </div>
        <button onClick={() => setSearch(true)} className="flex items-center gap-3 h-12 px-4 rounded-full font-bold text-sm text-[#C9C9C2] bg-white/10 mb-2"><Icon n="search" size={18} />Search<kbd className="ml-auto text-xs opacity-70">Ctrl K</kbd></button>
        {NAV_GROUPS.map((g) => (
          <div key={g.title} className="flex flex-col gap-0.5 mb-1">
            <p className="px-4 pt-2 pb-1 text-[11px] font-extrabold uppercase tracking-wider text-[#8F8F88]">{g.title}</p>
            {g.items.map((i) => (
              <NavLink key={i.to} to={i.to} end={i.end}
                className={({ isActive }) => cn('flex items-center gap-3 h-10 px-4 rounded-full font-bold text-sm shrink-0', isActive ? 'bg-lime text-[#1F1F1F]' : 'text-[#C9C9C2] hover:bg-white/10')}>
                <Icon n={i.icon} size={18} />{i.label}
              </NavLink>
            ))}
          </div>
        ))}
        <div className="mt-auto">
          <NavLink to="/settings" className={({ isActive }) => cn('flex items-center gap-3 h-12 px-4 rounded-full font-bold text-sm', isActive ? 'bg-lime text-[#1F1F1F]' : 'text-[#C9C9C2] hover:bg-white/10')}>
            <Icon n="settings" size={18} />Settings
          </NavLink>
          <div className="mt-3 rounded-3xl bg-white/10 p-3 text-xs text-[#C9C9C2] flex flex-col gap-2">
            <SyncChip dark />
            <div>{online ? 'Saved on this device. Works offline.' : 'Offline. Changes are saved here and sync later.'}</div>
          </div>
        </div>
      </aside>

      <button onClick={() => setSearch(true)} aria-label="Search" className="lg:hidden fixed top-4 right-4 z-20 w-11 h-11 rounded-full bg-ink text-[#F2F2EE] grid place-items-center"><Icon n="search" size={18} /></button>
      <main className="flex-1 min-w-0 lg:ml-[272px] px-4 pt-16 lg:pt-4 pb-32 lg:px-8 lg:pb-10 max-w-[1400px] w-full mx-auto">
        <BackupBanner />
        <Outlet />
        <TimerChip />
      </main>

      {/* Mobile floating nav */}
      <nav className="lg:hidden fixed bottom-4 left-1/2 -translate-x-1/2 bg-ink rounded-full p-2 flex gap-1 shadow-xl z-20" aria-label="Main">
        {NAV.filter((i) => i.m).map((i) => (
          <NavLink key={i.to} to={i.to} end={i.end} aria-label={i.label}
            className={({ isActive }) => cn('w-14 h-14 rounded-full grid place-items-center', isActive ? 'bg-white text-[#1F1F1F]' : 'text-[#F2F2EE]')}>
            <Icon n={i.icon} size={22} />
          </NavLink>
        ))}
        <NavLink to="/more" aria-label="More" className={({ isActive }) => cn('w-14 h-14 rounded-full grid place-items-center', isActive ? 'bg-white text-[#1F1F1F]' : 'text-[#F2F2EE]')}><Icon n="more" size={22} sw={3} /></NavLink>
      </nav>
    </div>
  )
}
