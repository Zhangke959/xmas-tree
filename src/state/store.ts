import { create } from 'zustand'
import type { Ornament, TreeState } from './schema'
import { PALETTE_COLORS, SCHEMA_VERSION } from './schema'
import { defaultState, makeOrnament } from './defaults'
import { migrate } from './codec'

interface EditorStore {
  state: TreeState
  setState: (s: TreeState) => void
  update: (fn: (s: TreeState) => TreeState) => void
  addOrnament: (kind: Ornament['kind'], x: number, y: number, color?: string) => void
  moveOrnament: (id: string, x: number, y: number) => void
  removeOrnament: (id: string) => void
}

const DRAFT_KEY = 'xmas:draft:v4'

/** 读草稿：坏了就当没有，永远不阻塞编辑器 */
function readDraft(): TreeState | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<TreeState> | null
    if (!parsed || typeof parsed !== 'object' || parsed.v !== SCHEMA_VERSION) return null
    return migrate(parsed)
  } catch {
    return null
  }
}

export const useEditor = create<EditorStore>((set, get) => ({
  state: readDraft() ?? defaultState(),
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

/** 草稿自动保存：没有「保存」按钮，改完就算数 */
let saveTimer: number | undefined
useEditor.subscribe((s) => {
  window.clearTimeout(saveTimer)
  saveTimer = window.setTimeout(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...s.state, ts: Date.now() }))
    } catch {
      /* 隐私模式 / 配额满：忽略 */
    }
  }, 250)
})

/** 清空本地草稿并回到默认的树 */
export function resetDraft(): TreeState {
  try {
    localStorage.removeItem(DRAFT_KEY)
  } catch {
    /* ignore */
  }
  const fresh = defaultState()
  useEditor.setState({ state: fresh })
  return fresh
}

export function randomColor(state: TreeState): string {
  const colors = PALETTE_COLORS[state.scene.palette]
  return colors[Math.floor(Math.random() * colors.length)]
}