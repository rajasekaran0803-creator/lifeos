import { create } from 'zustand'
interface Toast { id: number; msg: string; undo?: () => void }
interface S { toasts: Toast[]; push: (msg: string, undo?: () => void) => void; dismiss: (id: number) => void }
let n = 0
export const useToast = create<S>((set, get) => ({
  toasts: [],
  push: (msg, undo) => {
    const id = ++n
    set({ toasts: [...get().toasts, { id, msg, undo }] })
    setTimeout(() => get().dismiss(id), 6000)
  },
  dismiss: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) })
}))
