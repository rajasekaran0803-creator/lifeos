import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { beep } from '../lib/alarms'
import { ringNow } from '../lib/ring'
import { useThoughtCfg } from '../store/thoughts'
import { useTimer } from '../store/timer'
import { Icon } from './Icon'

/** Full-screen ring for alarms, the hourly check-in and finished timers. Repeats the chime until dismissed. */
export function RingModal() {
  const ring = useTimer((s) => s.ring); const setRing = useTimer((s) => s.setRing); const nav = useNavigate(); const sound = useThoughtCfg((s) => s.sound)
  useEffect(() => {
    if (!ring || !sound) return
    let n = 0; const id = setInterval(() => { if (++n > 8) clearInterval(id); else beep() }, 6000); return () => clearInterval(id)
  }, [ring, sound])
  useEffect(() => { if (!ring) return; const k = (e: KeyboardEvent) => e.key === 'Escape' && setRing(null); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [ring, setRing])
  if (!ring) return null
  const snooze = () => { const r = ring; setRing(null); setTimeout(() => ringNow(r, sound), 5 * 60000) }
  return (
    <div className="fixed inset-0 z-[60] bg-black/60 grid place-items-center p-4" role="alertdialog" aria-modal="true" aria-labelledby="ring-title">
      <div className="bg-sf rounded-[36px] p-6 w-full max-w-sm flex flex-col gap-4 text-center items-center">
        <span className="w-16 h-16 rounded-full bg-lime text-[#1F1F1F] grid place-items-center"><Icon n={ring.hourly ? 'bulb' : 'bell'} size={30} /></span>
        <h2 id="ring-title" className="text-2xl font-extrabold">{ring.title}</h2>
        {ring.hourly
          ? <button autoFocus onClick={() => { setRing(null); nav(`/thoughts?hour=${ring.hour ?? new Date().getHours()}`) }} className="h-12 w-full rounded-full btn-primary font-extrabold">Check in now</button>
          : <button autoFocus onClick={() => setRing(null)} className="h-12 w-full rounded-full btn-primary font-extrabold">Dismiss</button>}
        <div className="flex gap-2 w-full">
          <button onClick={snooze} className="h-12 flex-1 rounded-full btn-secondary font-extrabold">Snooze 5 min</button>
          {ring.hourly && <button onClick={() => setRing(null)} className="h-12 flex-1 rounded-full btn-secondary font-extrabold">Later</button>}
        </div>
      </div>
    </div>
  )
}
