import Dexie, { type Table } from 'dexie'

export type Priority = 'urgent' | 'high' | 'medium' | 'low' | 'none'
export type Status = 'inbox' | 'todo' | 'doing' | 'waiting' | 'done'

export interface Task {
  id: string
  title: string
  notes?: string
  status: Status
  priority: Priority
  dueDate?: string // YYYY-MM-DD
  startTime?: string // HH:mm
  durationMin?: number
  tags: string[]
  goalId?: string
  createdAt: number
  updatedAt: number
  completedAt?: number
  deletedAt?: number
  dirty: 0 | 1 // pending sync
}

export interface Habit {
  id: string; name: string; days: number[] // scheduled weekdays, 0=Sun..6=Sat
  goalId?: string; pausedAt?: number
  createdAt: number; updatedAt: number; deletedAt?: number; dirty: 0 | 1
}
/** One check-in. Rows are soft-deleted on un-check so the change syncs; a day counts as done if any live row exists. */
export interface HabitLog {
  id: string; habitId: string; date: string
  createdAt: number; updatedAt: number; deletedAt?: number; dirty: 0 | 1
}
export interface Milestone { id: string; title: string; done: boolean }
export interface Goal {
  id: string; title: string; why?: string; area: string; dueDate?: string
  milestones: Milestone[]
  target?: number; current?: number; unit?: string // used when there are no milestones
  createdAt: number; updatedAt: number; completedAt?: number; deletedAt?: number; dirty: 0 | 1
}

export interface Setting { key: string; value: unknown }

class LifeOSDB extends Dexie {
  tasks!: Table<Task, string>
  settings!: Table<Setting, string>
  habits!: Table<Habit, string>
  habitLogs!: Table<HabitLog, string>
  goals!: Table<Goal, string>
  constructor(name = 'lifeos') {
    super(name)
    this.version(1).stores({
      tasks: 'id, status, priority, dueDate, updatedAt, deletedAt, dirty',
      settings: 'key'
    })
    this.version(2).stores({
      habits: 'id, updatedAt, deletedAt, dirty',
      habitLogs: 'id, habitId, date, [habitId+date], updatedAt, deletedAt, dirty',
      goals: 'id, updatedAt, deletedAt, dirty'
    })
  }
}

export const db = new LifeOSDB()
export const newId = () => crypto.randomUUID()
