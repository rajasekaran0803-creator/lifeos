import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface T {
  hourly: boolean; start: number; end: number; sound: boolean; affirmations: string[]
  set: (p: Partial<Omit<T, 'set'>>) => void
}
/** Device-level preferences for the hourly check-in. */
export const useThoughtCfg = create<T>()(persist((set) => ({
  hourly: true, start: 8, end: 21, sound: true, affirmations: [],
  set: (p) => set(p)
}), { name: 'lifeos-thoughts' }))
