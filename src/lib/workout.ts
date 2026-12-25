import type { ExMode, SetEntry, Workout } from '../db'
import { weekDays } from './period'

export const KINDS = [['calisthenics', 'Calisthenics'], ['strength', 'Strength'], ['cardio', 'Cardio'], ['mobility', 'Mobility'], ['other', 'Other']] as const
export const kindLabel = (k: string) => KINDS.find((x) => x[0] === k)?.[1] ?? k
/** Common moves offered as suggestions while typing. Not stored. */
export const SUGGESTIONS: [string, ExMode][] = [
  ['Push-ups', 'reps'], ['Pull-ups', 'reps'], ['Chin-ups', 'reps'], ['Dips', 'reps'], ['Bodyweight squats', 'reps'], ['Pistol squats', 'reps'], ['Lunges', 'reps'], ['Burpees', 'reps'], ['Sit-ups', 'reps'], ['Leg raises', 'reps'], ['Inverted rows', 'reps'], ['Pike push-ups', 'reps'], ['Muscle-ups', 'reps'],
  ['Plank', 'time'], ['L-sit', 'time'], ['Handstand hold', 'time'], ['Dead hang', 'time'], ['Wall sit', 'time'], ['Front lever hold', 'time'], ['Running', 'time'], ['Skipping rope', 'time'],
  ['Bench press', 'weighted'], ['Squat', 'weighted'], ['Deadlift', 'weighted'], ['Overhead press', 'weighted'], ['Barbell row', 'weighted'], ['Weighted pull-ups', 'weighted'], ['Weighted dips', 'weighted'], ['Bicep curl', 'weighted']
]

/** The number a set is ranked by: reps, weight or seconds depending on how the exercise is measured. */
export const setScore = (mode: ExMode, s: SetEntry) => mode === 'time' ? s.seconds ?? 0 : mode === 'weighted' ? (s.reps ? s.weight ?? 0 : 0) : s.reps ?? 0
export const setDone = (mode: ExMode, s: SetEntry) => mode === 'time' ? !!s.seconds : !!s.reps
export const setText = (mode: ExMode, s: SetEntry) => mode === 'time' ? `${s.seconds ?? 0}s` : mode === 'weighted' ? `${s.reps ?? 0} × ${s.weight ?? 0}kg` : `${s.reps ?? 0}`
export const unitOf = (mode: ExMode) => mode === 'time' ? 's' : mode === 'weighted' ? 'kg' : ' reps'

export interface PR { name: string; mode: ExMode; best: number; reps?: number; date: string; sessions: number; last: string }
/** Personal best per exercise (names compared ignoring case), across live workouts. */
export function personalBests(ws: Workout[]): PR[] {
  const m = new Map<string, PR>()
  for (const w of [...ws].sort((a, b) => a.date.localeCompare(b.date))) for (const e of w.exercises) {
    const key = e.name.trim().toLowerCase(); if (!key) continue
    const sets = e.sets.filter((s) => setDone(e.mode, s)); if (!sets.length) continue
    const cur = m.get(key) ?? { name: e.name.trim(), mode: e.mode, best: 0, date: w.date, sessions: 0, last: w.date }
    cur.sessions++; cur.last = w.date; cur.mode = e.mode
    for (const s of sets) { const v = setScore(e.mode, s); if (v >= cur.best && v > 0) { cur.best = v; cur.date = w.date; cur.reps = e.mode === 'weighted' ? s.reps : undefined } }
    m.set(key, cur)
  }
  return [...m.values()].sort((a, b) => b.last.localeCompare(a.last) || a.name.localeCompare(b.name))
}
export const totalSets = (w: Workout) => w.exercises.reduce((n, e) => n + e.sets.filter((s) => setDone(e.mode, s)).length, 0)
export const totalReps = (w: Workout) => w.exercises.reduce((n, e) => n + (e.mode === 'time' ? 0 : e.sets.reduce((a, s) => a + (s.reps ?? 0), 0)), 0)
export const inWeekCount = (ws: Workout[], weekStartISO: string) => { const d = new Set(weekDays(weekStartISO)); return ws.filter((w) => d.has(w.date)).length }
