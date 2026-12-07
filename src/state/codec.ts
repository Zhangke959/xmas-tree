import LZString from 'lz-string'
import type {
  GiftKind,
  MusicId,
  Ornament,
  OrnamentKind,
  PaletteId,
  SceneId,
  SnowLevel,
  Topper,
  TreeState,
  TreeStyle,
} from './schema'
import { PALETTE_COLORS, SCHEMA_VERSION, STOCKING_SKINS } from './schema'
import { defaultState, uid } from './defaults'

/**
 * 链接里只放「紧凑数组」，不放整份 JSON：
 * 位置只保留 3 位小数、颜色用调色板下标、枚举用序号。
 * 这样一默认棵树大约 400 字符，二维码不会密到扫不动。
 */

const SCENES: SceneId[] = ['snowforest', 'cozyroom', 'aurora', 'starry', 'pure']
const SNOWS: SnowLevel[] = ['none', 'light', 'heavy']
const STYLES: TreeStyle[] = ['classic', 'neon', 'candy', 'line']
const TOPPERS: Topper[] = ['star', 'angel', 'none']
const KINDS: OrnamentKind[] = [
  'bauble',
  'bell',
  'cane',
  'gift',
  'cookie',
  'snowflake',
  'light',
  'star',
]
const PALETTES: PaletteId[] = ['warm', 'mint', 'berry', 'gold']
const GIFTS: GiftKind[] = ['text', 'coupon', 'draw']
const MUSICS: MusicId[] = ['jingle', 'silent', 'waltz', 'none']
const SKINS = STOCKING_SKINS.map((s) => s.id)

/** 4 套调色板去重后的颜色表，下标即编码 */
const COLORS: string[] = [...new Set(Object.values(PALETTE_COLORS).flat())]

const idx = <T,>(list: T[], v: T) => Math.max(0, list.indexOf(v))

function colorCode(color: string): number | string {
  const i = COLORS.indexOf(color)
  return i >= 0 ? i : color
}

function decodeColor(code: unknown): string {
  if (typeof code === 'number' && COLORS[code]) return COLORS[code]
  if (typeof code === 'string' && code) return code
  return '#c94f45'
}

const unit = (n: number) => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0.5)

type Compact = {
  v: number
  s: [number, number, number]
  t: [number, number, number]
  o: Array<[number, number, number, number | string]>
  k: [number, number, string, string]
  m: [string, string, string]
  u: number
}

export function encodeState(state: TreeState): string {
  const data: Compact = {
    v: 2,
    s: [
      idx(SCENES, state.scene.bg),
      idx(PALETTES, state.scene.palette),
      idx(SNOWS, state.scene.snow),
    ],
    t: [idx(STYLES, state.tree.style), idx(TOPPERS, state.tree.topper), state.tree.size],
    o: state.ornaments.map((o) => [
      Math.round(o.x * 1000),
      Math.round(o.y * 1000),
      idx(KINDS, o.kind),
      colorCode(o.color),
    ]),
    k: [
      idx(SKINS, state.stocking.skin),
      idx(GIFTS, state.stocking.gift.kind),
      state.stocking.gift.title,
      state.stocking.gift.body,
    ],
    m: [state.message.to, state.message.from, state.message.text],
    u: idx(MUSICS, state.music),
  }
  return LZString.compressToEncodedURIComponent(JSON.stringify(data))
}

export function decodeState(payload: string): TreeState | null {
  try {
    const json = LZString.decompressFromEncodedURIComponent(payload)
    if (!json) return null
    const raw = JSON.parse(json)
    if (raw && Array.isArray(raw.s) && Array.isArray(raw.o)) return fromCompact(raw as Compact)
    return migrate(raw as Partial<TreeState>)
  } catch {
    return null
  }
}

function fromCompact(raw: Compact): TreeState {
  const base = defaultState()
  const pick = <T,>(list: T[], i: unknown, fallback: T): T =>
    typeof i === 'number' && list[i] !== undefined ? list[i] : fallback

  const ornaments: Ornament[] = (Array.isArray(raw.o) ? raw.o : []).map((it) => {
    const item = Array.isArray(it) ? it : []
    return {
      id: uid(),
      kind: pick(KINDS, item[2], 'bauble'),
      x: unit((item[0] ?? 500) / 1000),
      y: unit((item[1] ?? 400) / 1000),
      color: decodeColor(item[3]),
    }
  })

  const s = Array.isArray(raw.s) ? raw.s : []
  const t = Array.isArray(raw.t) ? raw.t : []
  const k = Array.isArray(raw.k) ? raw.k : []
  const m = Array.isArray(raw.m) ? raw.m : []

  return {
    v: SCHEMA_VERSION,
    scene: {
      bg: pick(SCENES, s[0], base.scene.bg),
      palette: pick(PALETTES, s[1], base.scene.palette),
      snow: pick(SNOWS, s[2], base.scene.snow),
    },
    tree: {
      style: pick(STYLES, t[0], base.tree.style),
      topper: pick(TOPPERS, t[1], base.tree.topper),
      size: typeof t[2] === 'number' ? t[2] : base.tree.size,
    },
    ornaments,
    stocking: {
      skin: pick(SKINS, k[0], base.stocking.skin),
      gift: {
        kind: pick(GIFTS, k[1], base.stocking.gift.kind),
        title: typeof k[2] === 'string' ? k[2] : base.stocking.gift.title,
        body: typeof k[3] === 'string' ? k[3] : base.stocking.gift.body,
      },
    },
    message: {
      to: typeof m[0] === 'string' ? m[0] : base.message.to,
      from: typeof m[1] === 'string' ? m[1] : base.message.from,
      text: typeof m[2] === 'string' ? m[2] : base.message.text,
    },
    music: pick(MUSICS, raw.u, base.music),
    ts: Date.now(),
  }
}

/** 老链接 / 缺字段兜底，保证永远不白屏 */
export function migrate(raw: Partial<TreeState>): TreeState {
  const base = defaultState()
  const merged: TreeState = {
    v: SCHEMA_VERSION,
    scene: { ...base.scene, ...(raw.scene ?? {}) },
    tree: { ...base.tree, ...(raw.tree ?? {}) },
    ornaments: Array.isArray(raw.ornaments) ? raw.ornaments : base.ornaments,
    stocking: {
      ...base.stocking,
      ...(raw.stocking ?? {}),
      gift: { ...base.stocking.gift, ...(raw.stocking?.gift ?? {}) },
    },
    message: { ...base.message, ...(raw.message ?? {}) },
    music: raw.music ?? base.music,
    ts: raw.ts ?? Date.now(),
  }
  return merged
}

const PREFIX = '#/t/'

export function parsePayloadFromHash(hash: string): string | null {
  if (!hash.startsWith(PREFIX)) return null
  const payload = hash.slice(PREFIX.length)
  return payload.length > 2 ? payload : null
}

export function buildShareUrl(state: TreeState): string {
  const base = `${location.origin}${location.pathname}`
  return `${base}${PREFIX}${encodeState(state)}`
}