import { describe, expect, it } from 'vitest'
import { parseQuickAdd } from './parse'

const now = new Date(2026, 11, 24, 9, 0) // Thu 24 Dec 2026

describe('parseQuickAdd', () => {
  it('parses date, time, priority and tag', () => {
    const p = parseQuickAdd('Submit report tomorrow at 10am high priority #work', now)
    expect(p.title).toBe('Submit report')
    expect(p.dueDate).toBe('2026-12-25')
    expect(p.startTime).toBe('10:00')
    expect(p.priority).toBe('high')
    expect(p.tags).toEqual(['work'])
  })
  it('handles pm and durations', () => {
    const p = parseQuickAdd('Gym today 6:30pm 45m', now)
    expect(p.startTime).toBe('18:30'); expect(p.durationMin).toBe(45); expect(p.title).toBe('Gym')
  })
  it('resolves weekdays to the next occurrence', () => {
    expect(parseQuickAdd('Call mum on monday', now).dueDate).toBe('2026-12-28')
  })
  it('keeps plain titles untouched', () => {
    const p = parseQuickAdd('Buy milk', now); expect(p.title).toBe('Buy milk'); expect(p.dueDate).toBeUndefined()
  })
})
