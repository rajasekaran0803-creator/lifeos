import { useEffect, useRef } from 'react'
import { db } from '../db'
import { useLiveQuery } from 'dexie-react-hooks'
import { beep, dueNow } from './alarms'
import { todayISO } from './date'
import { useThoughtCfg } from '../store/thoughts'
import { useTimer } from '../store/timer'

/** Show a system notification. Desktop and some browsers use `new Notification`; Android needs the service worker. */
export async function notify(title: string, body?: string) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return
  const opts = { body, icon: `${import.meta.env.BASE_URL}icon.svg`, tag: title }
  try { new Notification(title, opts) } catch {
    try { const r = await navigator.serviceWorker?.getRegistration(); await r?.showNotification(title, opts) } catch { /* not allowed here */ }
  }
}
export const ringNow = (r: { title: string; body?: string; hourly?: boolean; hour?: number; alarmId?: string }, sound = true) => {
  useTimer.getState().setRing(r); if (sound) beep(); notify('LifeOS', r.title)
  try { navigator.vibrate?.([200, 100, 200]) } catch { /* ignore */ }
}

const FIRED = 'lifeos-fired'
/** Keys of alarms that already rang today, kept across reloads so a refresh does not ring again. */
const loadFired = () => { try { const j = JSON.parse(localStorage.getItem(FIRED) || '{}') as { d?: string; k?: string[] }; return new Set(j.d === todayISO() ? j.k : []) } catch { return new Set<string>() } }
const saveFired = (s: Set<string>) => { try { localStorage.setItem(FIRED, JSON.stringify({ d: todayISO(), k: [...s] })) } catch { /* storage full or blocked */ } }

/** Runs while the app is open: rings alarms and the hourly check-in, and finishes timers. */
export function useScheduler() {
  const alarms = useLiveQuery(() => db.alarms.filter((a) => !a.deletedAt).toArray(), [], [])
  const cfg = useThoughtCfg(); const fired = useRef(loadFired())
  useEffect(() => {
    const tick = () => {
      for (const d of dueNow(alarms, { enabled: cfg.hourly, start: cfg.start, end: cfg.end }, fired.current)) {
        fired.current.add(d.key); saveFired(fired.current); ringNow({ title: d.title, hourly: d.hourly, hour: d.hour, alarmId: d.id }, cfg.sound)
      }
      const t = useTimer.getState()
      if (t.endsAt && Date.now() >= t.endsAt) finishTimer(cfg.sound)
    }
    tick(); const id = setInterval(tick, 1000); return () => clearInterval(id)
  }, [alarms, cfg.hourly, cfg.start, cfg.end, cfg.sound])
}

export const focusKey = (date = todayISO()) => `focus:${date}`
export async function addFocus(minutes: number, date = todayISO()) {
  const cur = ((await db.settings.get(focusKey(date)))?.value as { count: number; minutes: number } | undefined) ?? { count: 0, minutes: 0 }
  await db.settings.put({ key: focusKey(date), value: { count: cur.count + 1, minutes: cur.minutes + minutes } })
}

function finishTimer(sound: boolean) {
  const t = useTimer.getState(); const mins = Math.round(t.totalMs / 60000)
  if (t.mode === 'focus' && t.phase === 'work') {
    addFocus(mins)
    if (t.brk > 0) { t.start({ mode: 'focus', ms: t.brk * 60000, label: 'Break', phase: 'break', brk: 0 }); ringNow({ title: `Focus done${t.label ? `: ${t.label}` : ''}. Take a ${t.brk} minute break.` }, sound); return }
    ringNow({ title: `Focus done${t.label ? `: ${t.label}` : ''}` }, sound)
  } else if (t.phase === 'break') ringNow({ title: 'Break over. Ready for the next focus round?' }, sound)
  else ringNow({ title: t.mode === 'rest' ? 'Rest over. Next set.' : `Timer done${t.label ? `: ${t.label}` : ''}` }, sound)
  t.reset()
}
