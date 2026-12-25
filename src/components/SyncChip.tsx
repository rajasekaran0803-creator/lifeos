import { useSync } from '../store/sync'
import { cn } from '../lib/cn'
import { Link } from 'react-router-dom'

const LABEL = { local: 'Local only', 'signed-out': 'Not syncing', idle: 'Synced', syncing: 'Syncing…', offline: 'Offline', error: 'Sync problem' } as const
export function SyncChip({ dark }: { dark?: boolean }) {
  const state = useSync((s) => s.state)
  const bad = state === 'error' || state === 'offline' || state === 'signed-out'
  return (
    <Link to="/settings" className={cn('inline-flex items-center gap-2 h-8 px-3 rounded-full text-xs font-extrabold', dark ? 'bg-white/10 text-[#F2F2EE]' : 'bg-sf')} aria-label={`Sync status: ${LABEL[state]}`}>
      <span className={cn('w-2 h-2 rounded-full', bad ? 'bg-amber' : 'bg-lime')} />{LABEL[state]}
    </Link>
  )
}
