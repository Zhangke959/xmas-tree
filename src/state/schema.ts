export const SCHEMA_VERSION = 1

export type SceneId = 'snowforest' | 'cozyroom' | 'aurora' | 'starry' | 'pure'
export type SnowLevel = 'none' | 'light' | 'heavy'
export type TreeStyle = 'classic' | 'neon' | 'candy' | 'line'
export type Topper = 'star' | 'angel' | 'none'
export type TreeTheme = 'pink' | 'blue' | 'green' | 'mixed'
export interface Specials {
  /** 相框（点开看照片） */
  photo: boolean
  /** 礼物盒（点开看礼物） */
  gift: boolean
  /** 贺卡（点开看祝福） */
  card: boolean
  /** 袜子 */
  sock: boolean
}
export type OrnamentKind =
  | 'bauble'
  | 'bell'
  | 'cane'
  | 'gift'
  | 'cookie'
  | 'snowflake'
  | 'light'
  | 'star'
export type GiftKind = 'text' | 'coupon' | 'draw'
export type MusicId = 'jingle' | 'silent' | 'waltz' | 'none'
export type PaletteId = 'warm' | 'mint' | 'berry' | 'gold'

export interface Ornament {
  id: string
  kind: OrnamentKind
  /** 归一化坐标（0~1），相对树的 400×520 viewBox */
  x: number
  y: number
  color: string
}

export interface Gift {
  kind: GiftKind
  title: string
  body: string
}

export interface Message {
  to: string
  from: string
  text: string
}

export interface TreeState {
  v: number
  /** 3D 粒子树配色 */
  theme: TreeTheme
  /** 树上的特殊挂饰开关 */
  specials: Specials
  /** 相框照片索引（对应 PHOTOS 预设） */
  photoId: number
  scene: { bg: SceneId; palette: PaletteId; snow: SnowLevel }
  tree: { style: TreeStyle; topper: Topper; size: number }
  ornaments: Ornament[]
  stocking: { skin: string; gift: Gift }
  message: Message
  music: MusicId
  ts: number
}

export const ORNAMENT_META: Record<
  OrnamentKind,
  { label: string; color: string; size: number }
> = {
  bauble: { label: '彩球', color: '#c94f45', size: 1 },
  bell: { label: '铃铛', color: '#d9a441', size: 1 },
  cane: { label: '拐杖糖', color: '#c94f45', size: 1 },
  gift: { label: '礼物盒', color: '#7fae8e', size: 1 },
  cookie: { label: '姜饼人', color: '#b5794a', size: 1 },
  snowflake: { label: '雪花', color: '#8fb6c9', size: 1 },
  light: { label: '灯珠', color: '#ffcf7d', size: 1 },
  star: { label: '小星星', color: '#d9a441', size: 1 },
}

export const SCENE_META: { id: SceneId; label: string }[] = [
  { id: 'snowforest', label: '雪夜森林' },
  { id: 'cozyroom', label: '温馨客厅' },
  { id: 'aurora', label: '极光' },
  { id: 'starry', label: '星空' },
  { id: 'pure', label: '素纸' },
]

export const TREE_META: { id: TreeStyle; label: string }[] = [
  { id: 'classic', label: '水彩松' },
  { id: 'neon', label: '霓虹' },
  { id: 'candy', label: '糖果' },
  { id: 'line', label: '线稿' },
]

export const THEME_META: { id: TreeTheme; label: string; hint: string }[] = [
  { id: 'pink', label: '粉心', hint: '粉色粒子 · 爱心开场' },
  { id: 'blue', label: '冰蓝', hint: '蓝色系粒子' },
  { id: 'green', label: '松绿', hint: '绿色系粒子' },
  { id: 'mixed', label: '流光', hint: '蓝绿金混色' },
]

export const PALETTE_COLORS: Record<PaletteId, string[]> = {
  warm: ['#c94f45', '#d9a441', '#7fae8e', '#e8a08c', '#a63d3a'],
  mint: ['#4f8f7b', '#e2c275', '#d97b6c', '#9cc3b2', '#3f6f5e'],
  berry: ['#9b2f4a', '#e0a458', '#6b8f71', '#d4a5a5', '#7c2238'],
  gold: ['#b8862f', '#d9b45b', '#8a6a3b', '#e5d3a1', '#6f5427'],
}

export const STOCKING_SKINS: { id: string; label: string; body: string; cuff: string; trim: string }[] = [
  { id: 'classic', label: '经典红', body: '#bf4a3f', cuff: '#f7f0e2', trim: '#e8c98a' },
  { id: 'forest', label: '森林绿', body: '#3f6f5e', cuff: '#f0e7d6', trim: '#d8b26a' },
  { id: 'berry', label: '莓果粉', body: '#c2707a', cuff: '#fbf2e6', trim: '#e9cfa0' },
  { id: 'night', label: '夜蓝', body: '#35506b', cuff: '#eef0e6', trim: '#c9b27c' },
]

export const MUSIC_META: { id: MusicId; label: string }[] = [
  { id: 'jingle', label: '铃儿响叮当' },
  { id: 'silent', label: '平安夜' },
  { id: 'waltz', label: '雪花圆舞曲' },
  { id: 'none', label: '不要音乐' },
]