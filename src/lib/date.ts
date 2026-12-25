export const pad = (n: number) => String(n).padStart(2, '0')
export const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const todayISO = () => toISO(new Date())
export const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x }
export function friendlyDate(iso?: string, now = new Date()) {
  if (!iso) return 'No date'
  const t = toISO(now)
  if (iso === t) return 'Today'
  if (iso === toISO(addDays(now, 1))) return 'Tomorrow'
  if (iso === toISO(addDays(now, -1))) return 'Yesterday'
  const d = new Date(iso + 'T00:00:00')
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
}
