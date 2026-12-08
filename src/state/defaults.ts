import type { Ornament, TreeState } from './schema'
import { PALETTE_COLORS, SCHEMA_VERSION } from './schema'

export function uid(): string {
  return Math.random().toString(36).slice(2, 7)
}

export function makeOrnament(
  kind: Ornament['kind'],
  x: number,
  y: number,
  color?: string,
): Ornament {
  return { id: uid(), kind, x, y, color: color ?? '#c94f45' }
}

export function defaultState(): TreeState {
  const colors = PALETTE_COLORS.warm
  const spots: Array<[Ornament['kind'], number, number]> = [
    ['bauble', 0.34, 0.3],
    ['bauble', 0.63, 0.34],
    ['bell', 0.46, 0.41],
    ['cane', 0.58, 0.49],
    ['gift', 0.34, 0.57],
    ['cookie', 0.64, 0.6],
    ['snowflake', 0.49, 0.66],
    ['bauble', 0.27, 0.71],
    ['star', 0.71, 0.76],
    ['bauble', 0.5, 0.83],
    ['light', 0.4, 0.47],
    ['light', 0.61, 0.44],
    ['light', 0.45, 0.74],
    ['light', 0.57, 0.79],
  ]
  return {
    v: SCHEMA_VERSION,
    theme: 'pink',
    specials: { photo: true, gift: true, card: true, sock: true },
    photoId: 0,
    scene: { bg: 'snowforest', palette: 'warm', snow: 'light' },
    tree: { style: 'classic', topper: 'star', size: 1 },
    ornaments: spots.map(([kind, x, y], i) =>
      makeOrnament(kind, x, y, colors[i % colors.length]),
    ),
    stocking: {
      skin: 'classic',
      gift: {
        kind: 'coupon',
        title: '藏在袜子里的礼物',
        body: '一张「随时找我」券：想聊天、想吃饭、想骂人，都算数。永久有效。',
      },
    },
    message: {
      to: '你',
      from: '我',
      text: '圣诞快乐！愿这棵树替我把一整年的好运，都挂在你身上。',
    },
    music: 'jingle',
    ts: Date.now(),
  }
}