import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import type { Workout } from '../db'
import { personalBests, totalReps, totalSets, inWeekCount } from './workout'
import { db } from '../db'
import { addPlan, startFromPlan, addWorkout, newExercise } from '../db/more'

const w = (date: string, exercises: Workout['exercises']): Workout => ({ id: date, date, kind: 'calisthenics', title: '', exercises, createdAt: 0, updatedAt: 0, dirty: 0 })
describe('workout maths', () => {
  const ws = [
    w('2026-12-20', [{ id: 'a', name: 'Pull-ups', mode: 'reps', sets: [{ reps: 5 }, { reps: 7 }, {}] }, { id: 'b', name: 'Plank', mode: 'time', sets: [{ seconds: 45 }] }]),
    w('2026-12-23', [{ id: 'c', name: 'pull-ups', mode: 'reps', sets: [{ reps: 6 }] }, { id: 'd', name: 'Bench press', mode: 'weighted', sets: [{ reps: 5, weight: 60 }, { reps: 3, weight: 70 }, { reps: 0, weight: 100 }] }])
  ]
  it('finds bests ignoring case and empty sets', () => {
    const pr = Object.fromEntries(personalBests(ws).map((p) => [p.name.toLowerCase(), p]))
    expect(pr['pull-ups']).toMatchObject({ best: 7, date: '2026-12-20', sessions: 2 })
    expect(pr['plank'].best).toBe(45)
    expect(pr['bench press']).toMatchObject({ best: 70, reps: 3 })
  })
  it('counts sets, reps and weekly sessions', () => {
    expect(totalSets(ws[0])).toBe(3); expect(totalReps(ws[0])).toBe(12)
    expect(inWeekCount(ws, '2026-12-21')).toBe(1); expect(inWeekCount(ws, '2026-12-14')).toBe(1)
  })
  it('starts a session from a plan with empty sets', async () => {
    await db.workouts.clear()
    const p = await addPlan('Push day', 'calisthenics', [{ id: 'x', name: 'Push-ups', mode: 'reps', sets: 3 }])
    const s = await startFromPlan(p)
    expect(s).toMatchObject({ title: 'Push day', kind: 'calisthenics', planId: p.id }); expect(s.exercises[0].sets).toHaveLength(3)
    expect(newExercise('Dips', 'reps', 0).sets).toHaveLength(1)
    await addWorkout('cardio'); expect(await db.workouts.count()).toBe(2)
  })
})
