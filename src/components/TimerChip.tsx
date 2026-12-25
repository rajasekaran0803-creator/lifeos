import { Link, useLocation } from 'react-router-dom'
import { fmt, timeLeft, useTimer } from '../store/timer'
import { useTick } from '../pages/Timer'
import { Icon } from './Icon'

/** Small floating readout while a timer is running, so it stays visible on every page. */
export function TimerChip() {
  const t = useTimer(); const on = !!t.endsAt; const loc = useLocation()
  useTick(on)
  if ((!on && t.pausedLeft == null) || loc.pathname.endsWith('/timer')) return null
  return <Link to="/timer" aria-label={`Timer ${fmt(timeLeft(t))} left`} className="fixed right-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] lg:bottom-4 z-30 h-12 px-5 rounded-full bg-ink text-[#F2F2EE] flex items-center gap-2 font-extrabold tabular-nums shadow-xl"><Icon n="timer" size={18} />{fmt(timeLeft(t))}</Link>
}
