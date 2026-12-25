import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type TimerMode = 'focus' | 'timer' | 'rest'
export interface FocusPreset { work: number; brk: number } // minutes
interface Ring { title: string; body?: string; hourly?: boolean; hour?: number; alarmId?: string }
interface S {
  mode: TimerMode; phase: 'work' | 'break'; label: string
  endsAt: number | null; pausedLeft: number | null; totalMs: number; brk: number
  ring: Ring | null
  start: (o: { mode: TimerMode; ms: number; label?: string; phase?: 'work' | 'break'; brk?: number }) => void
  pause: () => void; resume: () => void; reset: () => void
  setRing: (r: Ring | null) => void
}
export const useTimer = create<S>()(persist((set, get) => ({
  mode: 'focus', phase: 'work', label: '', endsAt: null, pausedLeft: null, totalMs: 0, brk: 0, ring: null,
  start: ({ mode, ms, label = '', phase = 'work', brk = 0 }) => set({ mode, phase, label, totalMs: ms, endsAt: Date.now() + ms, pausedLeft: null, brk }),
  pause: () => { const { endsAt } = get(); if (endsAt) set({ pausedLeft: Math.max(0, endsAt - Date.now()), endsAt: null }) },
  resume: () => { const { pausedLeft } = get(); if (pausedLeft != null) set({ endsAt: Date.now() + pausedLeft, pausedLeft: null }) },
  reset: () => set({ endsAt: null, pausedLeft: null, totalMs: 0, phase: 'work' }),
  setRing: (ring) => set({ ring })
}), { name: 'lifeos-timer', partialize: (s) => ({ mode: s.mode, phase: s.phase, label: s.label, endsAt: s.endsAt, pausedLeft: s.pausedLeft, totalMs: s.totalMs, brk: s.brk }) }))

export const fmt = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` }
export const timeLeft = (s: Pick<S, 'endsAt' | 'pausedLeft' | 'totalMs'>, now = Date.now()) => s.endsAt ? s.endsAt - now : s.pausedLeft ?? s.totalMs
