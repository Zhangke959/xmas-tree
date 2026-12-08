import LZString from 'lz-string'
import type {
  GiftKind,
  MusicId,
  Ornament,
  OrnamentKind,
  PaletteId,
  SceneId,
  SnowLevel,
  Specials,
  Topper,
  TreeState,
  TreeStyle,
  TreeTheme,
} from './schema'
import { PALETTE_COLORS, SCHEMA_VERSION, STOCKING_SKINS } from './schema'
import { defaultState, uid } from './defaults'

/**
 * 分享链接的编码分五代：
 *  - v5（当前）：v4 的位流 + 2 bit 背景音乐；
 *  - v4：位流 + base64url，前缀 `~`（无音乐字段，解码时按「不要音乐」处理）；
 *  - v3：2D 水彩版位流（只解不产，解码后映射到 3D 默认值）；
 *  - v2：紧凑数组 + LZString（历史链接，只解不产）；
 *  - v1：整份 JSON + LZString（最早的原型链接，只解不产）。
 * `~` 不在 LZString 的 URI 字母表里，所以前缀能可靠区分版本。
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

/** 4 套调色板去重后的颜色表，下标即编码（最多 31 个，留 31 作转义） */
const COLORS: string[] = [...new Set(Object.values(PALETTE_COLORS).flat())]
const COLOR_ESCAPE = 31

const idx = <T,>(list: T[], v: T) => Math.max(0, list.indexOf(v))

const unit = (n: number) => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0.5)

const V3_PREFIX = '~'
const V3_VERSION = 3
const V4_VERSION = 4
const V5_VERSION = 5

/** 位流里的主题下标：pink 追加在末尾，保证老链接的下标含义不变 */
const THEMES: TreeTheme[] = ['blue', 'green', 'mixed', 'pink']

/**
 * v3 的「默认文案」快照：与默认文案完全相同的字符串只占 1 bit，
 * 这样一棵没改过文字的自种树链接只有 100 字符出头。
 * 注意：这里必须冻结文案副本，不能引用 defaults.ts——否则以后改默认文案，
 * 老链接里被省掉的文字就会跟着变。
 */
const V3_DEFAULTS = {
  to: '你',
  from: '我',
  text: '圣诞快乐！愿这棵树替我把一整年的好运，都挂在你身上。',
  title: '藏在袜子里的礼物',
  body: '一张「随时找我」券：想聊天、想吃饭、想骂人，都算数。永久有效。',
} as const

type TextKey = keyof typeof V3_DEFAULTS

/**
 * 默认 14 个挂饰的快照（kind/x/y/颜色）。
 * 一挂饰都没动过的树只占 1 bit；动过才逐个编码。
 */
const V3_DEFAULT_ORNAMENTS: Array<[OrnamentKind, number, number, string]> = [
  ['bauble', 0.34, 0.3, '#c94f45'],
  ['bauble', 0.63, 0.34, '#d9a441'],
  ['bell', 0.46, 0.41, '#7fae8e'],
  ['cane', 0.58, 0.49, '#e8a08c'],
  ['gift', 0.34, 0.57, '#a63d3a'],
  ['cookie', 0.64, 0.6, '#c94f45'],
  ['snowflake', 0.49, 0.66, '#d9a441'],
  ['bauble', 0.27, 0.71, '#7fae8e'],
  ['star', 0.71, 0.76, '#e8a08c'],
  ['bauble', 0.5, 0.83, '#a63d3a'],
  ['light', 0.4, 0.47, '#c94f45'],
  ['light', 0.61, 0.44, '#d9a441'],
  ['light', 0.45, 0.74, '#7fae8e'],
  ['light', 0.57, 0.79, '#e8a08c'],
]

function isDefaultOrnaments(list: Ornament[]): boolean {
  if (list.length !== V3_DEFAULT_ORNAMENTS.length) return false
  return V3_DEFAULT_ORNAMENTS.every(([kind, x, y, color], i) => {
    const o = list[i]
    return (
      o.kind === kind &&
      Math.abs(o.x - x) < 1e-6 &&
      Math.abs(o.y - y) < 1e-6 &&
      o.color === color
    )
  })
}

function defaultOrnaments(): Ornament[] {
  return V3_DEFAULT_ORNAMENTS.map(([kind, x, y, color]) => ({ id: uid(), kind, x, y, color }))
}

/* ------------------------------ 位流读写 ------------------------------ */

class BitWriter {
  private bytes: number[] = []
  private cur = 0
  private used = 0

  bits(value: number, width: number) {
    for (let i = width - 1; i >= 0; i--) {
      this.cur = (this.cur << 1) | ((value >>> i) & 1)
      this.used++
      if (this.used === 8) {
        this.bytes.push(this.cur)
        this.cur = 0
        this.used = 0
      }
    }
  }

  varint(n: number) {
    let v = Math.max(0, Math.floor(n))
    while (v >= 0x80) {
      this.bits((v & 0x7f) | 0x80, 8)
      v >>>= 7
    }
    this.bits(v, 8)
  }

  text(s: string) {
    const bytes = new TextEncoder().encode(s ?? '')
    this.varint(bytes.length)
    for (const b of bytes) this.bits(b, 8)
  }

  finish(): Uint8Array {
    if (this.used > 0) {
      this.bytes.push((this.cur << (8 - this.used)) & 0xff)
      this.cur = 0
      this.used = 0
    }
    return Uint8Array.from(this.bytes)
  }
}

class BitReader {
  private pos = 0
  private cur = 0
  private left = 0

  constructor(private readonly bytes: Uint8Array) {}

  bits(width: number): number {
    let value = 0
    for (let i = 0; i < width; i++) {
      if (this.left === 0) {
        if (this.pos >= this.bytes.length) throw new Error('eof')
        this.cur = this.bytes[this.pos++]
        this.left = 8
      }
      this.left--
      value = (value << 1) | ((this.cur >>> this.left) & 1)
    }
    return value
  }

  varint(): number {
    let value = 0
    let shift = 0
    for (;;) {
      const b = this.bits(8)
      value |= (b & 0x7f) << shift
      if ((b & 0x80) === 0) break
      shift += 7
      if (shift > 21) throw new Error('varint')
    }
    return value >>> 0
  }

  text(): string {
    const len = this.varint()
    if (len > 20000) throw new Error('text too long')
    if (len === 0) return ''
    const out = new Uint8Array(len)
    for (let i = 0; i < len; i++) out[i] = this.bits(8)
    return new TextDecoder().decode(out)
  }
}

/* ------------------------------ base64url ------------------------------ */

function toBase64Url(bytes: Uint8Array): string {
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(s: string): Uint8Array {
  const padded = s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4)
  const bin = atob(padded)
  return Uint8Array.from(bin, (c) => c.charCodeAt(0))
}

/* ------------------------------ 编码 ------------------------------ */

export function encodeState(state: TreeState): string {
  const w = new BitWriter()
  w.bits(V5_VERSION, 4)
  w.bits(idx(THEMES, state.theme), 2)
  w.bits(state.specials.photo ? 1 : 0, 1)
  w.bits(state.specials.gift ? 1 : 0, 1)
  w.bits(state.specials.card ? 1 : 0, 1)
  w.bits(state.specials.sock ? 1 : 0, 1)
  w.bits(Math.min(7, Math.max(0, Math.round(state.photoId) || 0)), 3)
  w.bits(idx(MUSICS, state.music), 2)

  const strings: Array<[TextKey, string]> = [
    ['to', state.message.to],
    ['from', state.message.from],
    ['text', state.message.text],
    ['title', state.stocking.gift.title],
    ['body', state.stocking.gift.body],
  ]
  for (const [key, value] of strings) {
    const same = value === V3_DEFAULTS[key]
    w.bits(same ? 1 : 0, 1)
    if (!same) w.text(value)
  }

  return V3_PREFIX + toBase64Url(w.finish())
}

/** 旧的 v2 编码：紧凑数组 + LZString，仅解码器兼容用 */
function encodeStateV2(state: TreeState): string {
  const data = {
    v: 2,
    s: [idx(SCENES, state.scene.bg), idx(PALETTES, state.scene.palette), idx(SNOWS, state.scene.snow)],
    t: [idx(STYLES, state.tree.style), idx(TOPPERS, state.tree.topper), state.tree.size],
    o: state.ornaments.map((o) => {
      const c = COLORS.indexOf(o.color)
      return [Math.round(o.x * 1000), Math.round(o.y * 1000), idx(KINDS, o.kind), c >= 0 ? c : o.color]
    }),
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

/* ------------------------------ 解码 ------------------------------ */

export function decodeState(payload: string): TreeState | null {
  try {
    if (payload.startsWith(V3_PREFIX)) {
      const r = new BitReader(fromBase64Url(payload.slice(1)))
      const version = r.bits(4)
      if (version === V5_VERSION) return decodeStateV5(r)
      if (version === V4_VERSION) return decodeStateV4(r)
      if (version === V3_VERSION) return legacyView(decodeStateV3(r))
      return null
    }
    const json = LZString.decompressFromEncodedURIComponent(payload)
    if (!json) return null
    const raw = JSON.parse(json)
    if (raw && Array.isArray(raw.s) && Array.isArray(raw.o)) return legacyView(fromCompact(raw))
    return legacyView(migrate(raw as Partial<TreeState>))
  } catch {
    return null
  }
}

/** 3D 版字段缺失时的兜底：旧链接按树种映射配色 */
function legacyView(state: TreeState): TreeState {
  return {
    ...state,
    theme:
      state.tree.style === 'neon' ? 'blue' : state.tree.style === 'line' ? 'green' : 'mixed',
    specials: { photo: true, gift: true, card: true, sock: true },
    photoId: 0,
    music: 'none',
  }
}

function decodeStateV4(r: BitReader): TreeState {
  return decodeStateHead(r, false)
}

function decodeStateV5(r: BitReader): TreeState {
  return decodeStateHead(r, true)
}

function decodeStateHead(r: BitReader, withMusic: boolean): TreeState {
  const base = defaultState()
  const pick = <T,>(list: T[], i: number, fallback: T): T =>
    list[i] !== undefined ? list[i] : fallback

  const theme = pick(THEMES, r.bits(2), base.theme)
  const specials: Specials = {
    photo: r.bits(1) === 1,
    gift: r.bits(1) === 1,
    card: r.bits(1) === 1,
    sock: r.bits(1) === 1,
  }
  const photoId = Math.min(7, r.bits(3))
  const music = withMusic ? pick(MUSICS, r.bits(2), base.music) : 'none'

  const readText = (key: TextKey): string => (r.bits(1) === 1 ? V3_DEFAULTS[key] : r.text())
  const to = readText('to')
  const from = readText('from')
  const text = readText('text')
  const title = readText('title')
  const body = readText('body')

  return {
    ...base,
    theme,
    specials,
    photoId,
    ornaments: [],
    stocking: { skin: base.stocking.skin, gift: { kind: 'coupon', title, body } },
    message: { to, from, text },
    music,
    ts: Date.now(),
  }
}

function decodeStateV3(r: BitReader): TreeState {
  const base = defaultState()
  const pick = <T,>(list: T[], i: number, fallback: T): T =>
    list[i] !== undefined ? list[i] : fallback

  const scene = {
    bg: pick(SCENES, r.bits(3), base.scene.bg),
    palette: pick(PALETTES, r.bits(2), base.scene.palette),
    snow: pick(SNOWS, r.bits(2), base.scene.snow),
  }
  const tree = {
    style: pick(STYLES, r.bits(2), base.tree.style),
    topper: pick(TOPPERS, r.bits(2), base.tree.topper),
    size: 0.5 + r.bits(5) / 30,
  }

  const skin = pick(SKINS, r.bits(2), base.stocking.skin)
  const giftKind = pick(GIFTS, r.bits(2), base.stocking.gift.kind)
  const music = pick(MUSICS, r.bits(2), base.music)

  const ornamentsDefault = r.bits(1) === 1
  const ornaments: Ornament[] = []
  if (ornamentsDefault) {
    ornaments.push(...defaultOrnaments())
  } else {
    const count = r.bits(5)
    for (let i = 0; i < count; i++) {
      const x = r.bits(10) / 1023
      const y = r.bits(10) / 1023
      const kind = pick(KINDS, r.bits(3), 'bauble')
      const code = r.bits(5)
      const color =
        code === COLOR_ESCAPE
          ? `#${r.bits(24).toString(16).padStart(6, '0')}`
          : (COLORS[code] ?? '#c94f45')
      ornaments.push({ id: uid(), kind, x, y, color })
    }
  }

  const readText = (key: TextKey): string =>
    r.bits(1) === 1 ? V3_DEFAULTS[key] : r.text()
  const to = readText('to')
  const from = readText('from')
  const text = readText('text')
  const title = readText('title')
  const body = readText('body')

  return {
    ...base,
    v: SCHEMA_VERSION,
    scene,
    tree,
    ornaments,
    stocking: { skin, gift: { kind: giftKind, title, body } },
    message: { to, from, text },
    music,
    ts: Date.now(),
  }
}

function fromCompact(raw: Record<string, unknown>): TreeState {
  const base = defaultState()
  const pick = <T,>(list: T[], i: unknown, fallback: T): T =>
    typeof i === 'number' && list[i] !== undefined ? list[i] : fallback

  const decodingColor = (code: unknown): string =>
    typeof code === 'number' && COLORS[code]
      ? COLORS[code]
      : typeof code === 'string' && code
        ? code
        : '#c94f45'

  const list = Array.isArray(raw.o) ? raw.o : []
  const ornaments: Ornament[] = list.map((it) => {
    const item = Array.isArray(it) ? it : []
    return {
      id: uid(),
      kind: pick(KINDS, item[2], 'bauble'),
      x: unit((item[0] ?? 500) / 1000),
      y: unit((item[1] ?? 400) / 1000),
      color: decodingColor(item[3]),
    }
  })

  const s = Array.isArray(raw.s) ? raw.s : []
  const t = Array.isArray(raw.t) ? raw.t : []
  const k = Array.isArray(raw.k) ? raw.k : []
  const m = Array.isArray(raw.m) ? raw.m : []

  return {
    ...base,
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
    theme: raw.theme ?? base.theme,
    specials: { ...base.specials, ...(raw.specials ?? {}) },
    photoId: typeof raw.photoId === 'number' ? raw.photoId : base.photoId,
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