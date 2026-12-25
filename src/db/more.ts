import { db, newId, type GoodCategory, type GoodThing, type LearnItem, type Wish } from './index'
import { todayISO } from '../lib/date'
const now = () => Date.now()

export async function addGood(text: string, category: GoodCategory = 'other', date = todayISO()) {
  const t = now(); const g: GoodThing = { id: newId(), date, text: text.trim(), category, createdAt: t, updatedAt: t, dirty: 1 }
  await db.goodThings.add(g); return g
}
export const updateGood = (id: string, p: Partial<GoodThing>) => db.goodThings.update(id, { ...p, updatedAt: now(), dirty: 1 })
export const deleteGood = (id: string) => updateGood(id, { deletedAt: now() })
export const restoreGood = (id: string) => updateGood(id, { deletedAt: undefined })

export async function addLearn(title: string, p: Partial<LearnItem> = {}) {
  const t = now(); const l: LearnItem = { type: 'course', status: 'want', ...p, id: newId(), title: title.trim(), createdAt: t, updatedAt: t, dirty: 1 }
  await db.learning.add(l); return l
}
export const updateLearn = (id: string, p: Partial<LearnItem>) => db.learning.update(id, { ...p, updatedAt: now(), dirty: 1 })
export const deleteLearn = (id: string) => updateLearn(id, { deletedAt: now() })
export const restoreLearn = (id: string) => updateLearn(id, { deletedAt: undefined })

export async function addWish(name: string, p: Partial<Wish> = {}) {
  const t = now(); const w: Wish = { priority: 'medium', status: 'wanted', ...p, id: newId(), name: name.trim(), createdAt: t, updatedAt: t, dirty: 1 }
  await db.wishes.add(w); return w
}
export const updateWish = (id: string, p: Partial<Wish>) => db.wishes.update(id, { ...p, updatedAt: now(), dirty: 1 })
export const deleteWish = (id: string) => updateWish(id, { deletedAt: now() })
export const restoreWish = (id: string) => updateWish(id, { deletedAt: undefined })

// ---- Workouts
import type { ExMode, ExerciseEntry, Workout, WorkoutKind, WorkoutPlan, PlanExercise } from './index'
export async function addWorkout(kind: WorkoutKind, p: Partial<Workout> = {}) {
  const t = now(); const w: Workout = { date: todayISO(), title: '', exercises: [], ...p, kind, id: newId(), createdAt: t, updatedAt: t, dirty: 1 }
  await db.workouts.add(w); return w
}
export const updateWorkout = (id: string, p: Partial<Workout>) => db.workouts.update(id, { ...p, updatedAt: now(), dirty: 1 })
export const deleteWorkout = (id: string) => updateWorkout(id, { deletedAt: now() })
export const restoreWorkout = (id: string) => updateWorkout(id, { deletedAt: undefined })
export const newExercise = (name: string, mode: ExMode, sets = 1): ExerciseEntry => ({ id: newId(), name: name.trim(), mode, sets: Array.from({ length: Math.max(1, sets) }, () => ({})) })

export async function addPlan(name: string, kind: WorkoutKind, exercises: PlanExercise[] = []) {
  const t = now(); const p: WorkoutPlan = { id: newId(), name: name.trim(), kind, exercises, createdAt: t, updatedAt: t, dirty: 1 }
  await db.workoutPlans.add(p); return p
}
export const updatePlan = (id: string, p: Partial<WorkoutPlan>) => db.workoutPlans.update(id, { ...p, updatedAt: now(), dirty: 1 })
export const deletePlan = (id: string) => updatePlan(id, { deletedAt: now() })
export const restorePlan = (id: string) => updatePlan(id, { deletedAt: undefined })
/** Start a session from a plan: same exercises, empty sets ready to fill in. */
export const startFromPlan = (plan: WorkoutPlan) => addWorkout(plan.kind, { title: plan.name, planId: plan.id, exercises: plan.exercises.map((e) => newExercise(e.name, e.mode, e.sets)) })

// ---- Expenses
import type { Budget, Expense, ExpenseCategory } from './index'
export async function addExpense(amount: number, category: ExpenseCategory, note = '', date = todayISO()) {
  const t = now(); const e: Expense = { id: newId(), date, amount, category, note: note.trim() || undefined, createdAt: t, updatedAt: t, dirty: 1 }
  await db.expenses.add(e); return e
}
export const updateExpense = (id: string, p: Partial<Expense>) => db.expenses.update(id, { ...p, updatedAt: now(), dirty: 1 })
export const deleteExpense = (id: string) => updateExpense(id, { deletedAt: now() })
export const restoreExpense = (id: string) => updateExpense(id, { deletedAt: undefined })
/** One overall monthly budget row; setting 0 removes it. */
export async function setBudget(amount: number) {
  const rows = (await db.budgets.toArray()).filter((b) => !b.deletedAt && b.category === 'all').sort((a, b) => b.updatedAt - a.updatedAt)
  const t = now()
  if (rows[0]) return amount > 0 ? db.budgets.update(rows[0].id, { amount, updatedAt: t, dirty: 1 }) : db.budgets.update(rows[0].id, { deletedAt: t, updatedAt: t, dirty: 1 })
  if (amount > 0) { const b: Budget = { id: newId(), category: 'all', amount, createdAt: t, updatedAt: t, dirty: 1 }; await db.budgets.add(b) }
}
