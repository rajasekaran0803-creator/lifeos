import { db } from '../db'
import { toMin } from './schedule'
import { todayISO } from './date'
import { useToast } from '../store/toast'

const fired = new Set<string>()
export const LEAD_MIN = 10

/** Checks every 30s while the app is open. Fires once per task per day, LEAD_MIN minutes before start. */
export async function checkReminders(now = new Date()) {
  const today = todayISO(); const cur = now.getHours() * 60 + now.getMinutes()
  const due = await db.tasks.filter((t) => !t.deletedAt && t.status !== 'done' && t.dueDate === today && !!t.startTime).toArray()
  for (const t of due) {
    const start = toMin(t.startTime!), key = `${t.id}:${today}`
    if (cur >= start - LEAD_MIN && cur <= start + 5 && !fired.has(key)) {
      fired.add(key)
      const msg = `${t.title} starts at ${t.startTime}`
      useToast.getState().push(msg)
      if ('Notification' in window && Notification.permission === 'granted') new Notification('LifeOS', { body: msg, icon: `${import.meta.env.BASE_URL}icon.svg` })
    }
  }
}
export const startReminders = () => { checkReminders(); return setInterval(checkReminders, 30000) }
