import { create } from 'zustand'
import { persist } from 'zustand/middleware'

type Theme = 'light' | 'dark' | 'system'
interface UI { theme: Theme; setTheme: (t: Theme) => void; name: string; setName: (n: string) => void; currency: string; setCurrency: (c: string) => void }

export const useUI = create<UI>()(persist((set) => ({
  theme: 'system', setTheme: (theme) => set({ theme }),
  name: '', setName: (name) => set({ name }),
  currency: 'AED', setCurrency: (currency) => set({ currency: currency.trim().toUpperCase().slice(0, 4) })
}), { name: 'lifeos-ui' }))

export function applyTheme(t: Theme) {
  const dark = t === 'dark' || (t === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.classList.toggle('dark', dark)
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#050505' : '#232323')
}
