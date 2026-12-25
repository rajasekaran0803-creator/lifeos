import Dexie, { type Table } from 'dexie'

export type Priority = 'urgent' | 'high' | 'medium' | 'low' | 'none'
export type Recurrence = 'daily' | 'weekly' | 'monthly'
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
  projectId?: string
  /** Undated task planned for a whole week (key = Monday ISO date) or month (key = YYYY-MM). */
  horizon?: 'week' | 'month'
  horizonKey?: string
  recurrence?: Recurrence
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

export interface GroceryItem {
  id: string; name: string; qty?: string; category: string; checked: boolean; checkedAt?: number
  createdAt: number; updatedAt: number; deletedAt?: number; dirty: 0 | 1
}
export type MovieStatus = 'want' | 'watched'
export interface Movie {
  id: string; title: string; kind: 'movie' | 'series'; year?: number; status: MovieStatus
  rating?: number; notes?: string; watchedAt?: number
  createdAt: number; updatedAt: number; deletedAt?: number; dirty: 0 | 1
}

export type ProjectStatus = 'planned' | 'active' | 'done'
export interface Project {
  id: string; name: string; description?: string; status: ProjectStatus; dueDate?: string; color: 'lime' | 'lav' | 'ink' | 'amber' | 'gray'
  /** Freelance details (all optional) */
  client?: string; billing?: 'none' | 'fixed' | 'hourly'; amount?: number; hours?: number
  payment?: 'not_invoiced' | 'invoiced' | 'paid'; paidAt?: number
  createdAt: number; updatedAt: number; deletedAt?: number; dirty: 0 | 1
}
export interface NoteVersion { at: number; title: string; body: string }
export interface Note {
  id: string; title: string; body: string; folder?: string; tags: string[]; pinned: boolean; favorite: boolean
  projectId?: string; versions: NoteVersion[]
  createdAt: number; updatedAt: number; deletedAt?: number; dirty: 0 | 1
}
export interface JournalEntry {
  id: string; date: string; body: string; mood?: number; energy?: number; gratitude: string[]
  createdAt: number; updatedAt: number; deletedAt?: number; dirty: 0 | 1
}

export type GoodCategory = 'work' | 'health' | 'money' | 'family' | 'luck' | 'other'
export interface GoodThing {
  id: string; date: string; text: string; category: GoodCategory
  createdAt: number; updatedAt: number; deletedAt?: number; dirty: 0 | 1
}
export type LearnType = 'course' | 'certification' | 'skill' | 'book'
export type LearnStatus = 'want' | 'learning' | 'done'
export interface LearnItem {
  id: string; title: string; type: LearnType; provider?: string; status: LearnStatus
  done?: number; total?: number; unit?: string; targetDate?: string; examDate?: string; url?: string; earned?: boolean; notes?: string
  completedAt?: number
  createdAt: number; updatedAt: number; deletedAt?: number; dirty: 0 | 1
}
export type WishStatus = 'wanted' | 'saving' | 'bought'
export interface Wish {
  id: string; name: string; price?: number; url?: string; priority: 'high' | 'medium' | 'low'; neededBy?: string
  status: WishStatus; boughtAt?: number; notes?: string
  createdAt: number; updatedAt: number; deletedAt?: number; dirty: 0 | 1
}

export type WorkoutKind = 'calisthenics' | 'strength' | 'cardio' | 'mobility' | 'other'
export type ExMode = 'reps' | 'weighted' | 'time' // bodyweight reps | reps with added weight | hold/duration in seconds
export interface SetEntry { reps?: number; weight?: number; seconds?: number }
export interface ExerciseEntry { id: string; name: string; mode: ExMode; sets: SetEntry[] }
export interface Workout {
  id: string; date: string; kind: WorkoutKind; title: string; durationMin?: number; notes?: string; planId?: string
  exercises: ExerciseEntry[]
  createdAt: number; updatedAt: number; deletedAt?: number; dirty: 0 | 1
}
export interface PlanExercise { id: string; name: string; mode: ExMode; sets: number }
export interface WorkoutPlan {
  id: string; name: string; kind: WorkoutKind; exercises: PlanExercise[]
  createdAt: number; updatedAt: number; deletedAt?: number; dirty: 0 | 1
}

export type ExpenseCategory = 'food' | 'groceries' | 'transport' | 'bills' | 'shopping' | 'health' | 'fun' | 'education' | 'family' | 'other'
export interface Expense {
  id: string; date: string; amount: number; category: ExpenseCategory; note?: string
  createdAt: number; updatedAt: number; deletedAt?: number; dirty: 0 | 1
}
/** Monthly budget. category 'all' = overall budget. */
export interface Budget {
  id: string; category: 'all'; amount: number
  createdAt: number; updatedAt: number; deletedAt?: number; dirty: 0 | 1
}

export type ThoughtTone = 'positive' | 'neutral' | 'negative'
export interface Thought {
  id: string; date: string; hour: number; tone: ThoughtTone; note?: string; reframe?: string
  createdAt: number; updatedAt: number; deletedAt?: number; dirty: 0 | 1
}
export interface Alarm {
  id: string; label: string; time: string; days: number[] // 0 = Sunday .. 6 = Saturday; empty = every day
  enabled: boolean; createdAt: number; updatedAt: number; deletedAt?: number; dirty: 0 | 1
}

export interface Setting { key: string; value: unknown }

class LifeOSDB extends Dexie {
  tasks!: Table<Task, string>
  settings!: Table<Setting, string>
  habits!: Table<Habit, string>
  habitLogs!: Table<HabitLog, string>
  goals!: Table<Goal, string>
  groceryItems!: Table<GroceryItem, string>
  movies!: Table<Movie, string>
  projects!: Table<Project, string>
  notes!: Table<Note, string>
  journal!: Table<JournalEntry, string>
  goodThings!: Table<GoodThing, string>
  learning!: Table<LearnItem, string>
  wishes!: Table<Wish, string>
  workouts!: Table<Workout, string>
  expenses!: Table<Expense, string>
  budgets!: Table<Budget, string>
  workoutPlans!: Table<WorkoutPlan, string>
  thoughts!: Table<Thought, string>
  alarms!: Table<Alarm, string>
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
    this.version(3).stores({
      groceryItems: 'id, category, checked, updatedAt, deletedAt, dirty',
      movies: 'id, status, updatedAt, deletedAt, dirty'
    })
    this.version(4).stores({
      tasks: 'id, status, priority, dueDate, projectId, updatedAt, deletedAt, dirty',
      projects: 'id, status, updatedAt, deletedAt, dirty',
      notes: 'id, folder, pinned, updatedAt, deletedAt, dirty',
      journal: 'id, date, updatedAt, deletedAt, dirty'
    })
    this.version(5).stores({
      goodThings: 'id, date, updatedAt, deletedAt, dirty',
      learning: 'id, status, updatedAt, deletedAt, dirty',
      wishes: 'id, status, updatedAt, deletedAt, dirty'
    })
    this.version(6).stores({
      workouts: 'id, date, kind, updatedAt, deletedAt, dirty',
      workoutPlans: 'id, updatedAt, deletedAt, dirty'
    })
    this.version(7).stores({
      expenses: 'id, date, category, updatedAt, deletedAt, dirty',
      budgets: 'id, updatedAt, deletedAt, dirty'
    })
    this.version(8).stores({
      thoughts: 'id, date, [date+hour], tone, updatedAt, deletedAt, dirty',
      alarms: 'id, enabled, updatedAt, deletedAt, dirty'
    })
  }
}

export const db = new LifeOSDB()
export const newId = () => crypto.randomUUID()
