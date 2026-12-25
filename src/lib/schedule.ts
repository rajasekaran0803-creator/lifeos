import type { Task } from '../db'

export const toMin = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m }
export const fromMin = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
export const DEFAULT_DURATION = 30

export const range = (t: Pick<Task, 'startTime' | 'durationMin'>) => {
  if (!t.startTime) return null
  const s = toMin(t.startTime)
  return [s, s + (t.durationMin ?? DEFAULT_DURATION)] as const
}

/** Ids of scheduled, not-done tasks on the same day whose time ranges overlap another one. */
export function findConflicts(tasks: Task[]): Set<string> {
  const out = new Set<string>()
  const by = new Map<string, Task[]>()
  for (const t of tasks) if (t.dueDate && t.startTime && t.status !== 'done' && !t.deletedAt) by.set(t.dueDate, [...(by.get(t.dueDate) ?? []), t])
  for (const list of by.values()) {
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = range(list[i])!, b = range(list[j])!
      if (a[0] < b[1] && b[0] < a[1]) { out.add(list[i].id); out.add(list[j].id) }
    }
  }
  return out
}

/** Side-by-side lanes for overlapping blocks within one day, so they stay readable. Returns id -> [lane, lanesInCluster]. */
export function layoutLanes(tasks: Task[]): Map<string, [number, number]> {
  const items = tasks.filter((t) => t.startTime).map((t) => ({ t, r: range(t)! })).sort((a, b) => a.r[0] - b.r[0])
  const out = new Map<string, [number, number]>()
  let cluster: { id: string; lane: number }[] = [], laneEnds: number[] = [], clusterEnd = -1
  const flush = () => { for (const c of cluster) out.set(c.id, [c.lane, laneEnds.length]); cluster = []; laneEnds = [] }
  for (const { t, r } of items) {
    if (r[0] >= clusterEnd) { flush(); clusterEnd = -1 }
    let lane = laneEnds.findIndex((e) => e <= r[0])
    if (lane === -1) { lane = laneEnds.length; laneEnds.push(r[1]) } else laneEnds[lane] = r[1]
    cluster.push({ id: t.id, lane }); clusterEnd = Math.max(clusterEnd, r[1])
  }
  flush()
  return out
}
