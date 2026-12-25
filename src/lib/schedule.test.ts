import { describe, expect, it } from 'vitest'
import { findConflicts, layoutLanes } from './schedule'
import type { Task } from '../db'

const t = (id: string, startTime: string, durationMin: number, dueDate = '2026-12-25'): Task => ({
  id, title: id, status: 'todo', priority: 'none', tags: [], createdAt: 0, updatedAt: 0, dirty: 0, dueDate, startTime, durationMin
})

describe('findConflicts', () => {
  it('flags overlapping blocks on the same day', () => {
    expect([...findConflicts([t('a', '11:00', 60), t('b', '11:30', 60)])].sort()).toEqual(['a', 'b'])
  })
  it('does not flag back-to-back blocks or other days', () => {
    expect(findConflicts([t('a', '10:00', 60), t('b', '11:00', 30), t('c', '10:30', 30, '2026-12-26')]).size).toBe(0)
  })
  it('ignores done tasks', () => {
    const d = { ...t('b', '11:30', 60), status: 'done' as const }
    expect(findConflicts([t('a', '11:00', 60), d]).size).toBe(0)
  })
})

describe('layoutLanes', () => {
  it('puts overlapping blocks in separate lanes and resets after the cluster', () => {
    const m = layoutLanes([t('a', '10:00', 60), t('b', '10:30', 60), t('c', '13:00', 30)])
    expect(m.get('a')).toEqual([0, 2]); expect(m.get('b')).toEqual([1, 2]); expect(m.get('c')).toEqual([0, 1])
  })
})
