import { Link } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { NAV_GROUPS } from '../components/Shell'

const SUB: Record<string, string> = { '/review': 'Look back at your week', '/goals': 'Milestones and progress', '/workouts': 'Gym, calisthenics, cardio', '/learning': 'Courses and certifications', '/projects': 'Freelance and personal projects', '/notes': 'Folders, checklists, links', '/journal': 'Daily entry, mood, gratitude', '/good': 'Good things that happened', '/movies': 'To watch and watched', '/grocery': 'Shopping list by aisle', '/expenses': 'Track what you spend', '/wishes': 'Things you want to buy', '/insights': 'Completion and overdue' }
export function More() {
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-4xl font-extrabold tracking-tight">More</h1>
      {NAV_GROUPS.map((g) => { const items = g.items.filter((i) => !i.m); return items.length ? (
        <section key={g.title} aria-label={g.title} className="flex flex-col gap-3">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-mu px-1">{g.title}</h2>
          {items.map((i) => (
            <Link key={i.to} to={i.to} className="rounded-[28px] bg-sf p-5 flex items-center gap-4 min-h-20">
              <span className="w-12 h-12 rounded-full bg-lime text-[#1F1F1F] grid place-items-center"><Icon n={i.icon} /></span>
              <span className="flex-1"><b className="block text-lg">{i.label}</b><span className="text-sm text-mu font-semibold">{SUB[i.to]}</span></span>
              <Icon n="arrow" size={18} />
            </Link>))}
        </section>) : null })}
      <Link to="/settings" className="rounded-[28px] bg-sf p-5 flex items-center gap-4 min-h-20">
        <span className="w-12 h-12 rounded-full bg-lime text-[#1F1F1F] grid place-items-center"><Icon n="settings" /></span>
        <span className="flex-1"><b className="block text-lg">Settings</b><span className="text-sm text-mu font-semibold">Theme, account, backup</span></span><Icon n="arrow" size={18} />
      </Link>
    </div>
  )
}
