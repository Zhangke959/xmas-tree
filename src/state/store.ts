import { create } from 'zustand'
import type { Ornament, TreeState } from './schema'
import { PALETTE_COLORS } from './schema'
import { defaultState, makeOrnament } from './defaults'

interface EditorStore {
  state: TreeState
  setState: (s: TreeState) => void
  update: (fn: (s: TreeState) => TreeState) => void
  addOrnament: (kind: Ornament['kind'], x: number, y: number, color?: string) => void
  moveOrnament: (id: string, x: number, y: number) => void
  removeOrnament: (id: string) => void
}

export const useEditor = create<EditorStore>((set, get) => ({
  state: defaultState(),
  setState: (s) => set({ state: s }),
  update: (fn) => set({ state: fn(get().state) }),
  addOrnament: (kind, x, y, color) =>
    set((store) => ({
      state: {
        ...store.state,
        ornaments: [
          ...store.state.ornaments,
          makeOrnament(kind, x, y, color ?? randomColor(store.state)),
        ],
      },
    })),
  moveOrnament: (id, x, y) =>
    set((store) => ({
      state: {
        ...store.state,
        ornaments: store.state.ornaments.map((o) => (o.id === id ? { ...o, x, y } : o)),
      },
    })),
  removeOrnament: (id) =>
    set((store) => ({
      state: {
        ...store.state,
        ornaments: store.state.ornaments.filter((o) => o.id !== id),
      },
    })),
}))

export function randomColor(state: TreeState): string {
  const colors = PALETTE_COLORS[state.scene.palette]
  return colors[Math.floor(Math.random() * colors.length)]
}