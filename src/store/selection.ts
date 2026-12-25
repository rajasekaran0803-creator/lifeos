import { create } from 'zustand'
interface S { openId: string | null; open: (id: string | null) => void; searchOpen: boolean; setSearch: (b: boolean) => void }
export const useSel = create<S>((set) => ({ openId: null, open: (openId) => set({ openId }), searchOpen: false, setSearch: (searchOpen) => set({ searchOpen }) }))
