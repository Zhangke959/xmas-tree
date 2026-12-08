import QRCode from 'qrcode'
import type { TreeState } from '../state/schema'

/**
 * 分享海报：1080×1920 竖图。
 * 树是 WebGL 实时渲染出来的透明 PNG，叠在夜空底色上；底部放二维码。
 * 朋友圈 / 群聊里发图比发链接可靠，链接负责互动，海报负责传播。
 */

const W = 1080
const H = 1920

const FONT = '"Microsoft YaHei", "PingFang SC", "Noto Sans SC", "Hiragino Sans GB", sans-serif'

function seeded(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('tree image failed'))
    img.src = src
  })
}

/** 中文按字断行，遇到 \n 强制换行 */
function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const lines: string[] = []
  for (const paragraph of text.split(/\n+/)) {
    let line = ''
    for (const ch of paragraph) {
      const next = line + ch
      if (line && ctx.measureText(next).width > maxWidth) {
        lines.push(line)
        line = ch
      } else {
        line = next
      }
    }
    if (line) lines.push(line)
  }
  return lines
}

/** 两行长度尽量均衡，避免第二行只剩两三个字 */
function wrapBalanced(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const greedy = wrapText(ctx, text, maxWidth)
  if (greedy.length <= 1) return greedy
  const total = ctx.measureText(text).width
  const target = Math.ceil(total / greedy.length) + 8
  const balanced = wrapText(ctx, text, Math.min(maxWidth, target))
  return balanced.length <= Math.min(maxLines, greedy.length) ? balanced : greedy
}

function drawBackdrop(ctx: CanvasRenderingContext2D, pink: boolean): void {
  const sky = ctx.createLinearGradient(0, 0, 0, H)
  if (pink) {
    sky.addColorStop(0, '#0a0209')
    sky.addColorStop(0.34, '#2a0a1e')
    sky.addColorStop(0.62, '#3a0f29')
    sky.addColorStop(1, '#0a0209')
  } else {
    sky.addColorStop(0, '#04060e')
    sky.addColorStop(0.34, '#0a1533')
    sky.addColorStop(0.62, '#0b1b3c')
    sky.addColorStop(1, '#04060e')
  }
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, W, H)

  const halo = ctx.createRadialGradient(W / 2, 760, 40, W / 2, 760, 700)
  halo.addColorStop(0, pink ? 'rgba(255, 120, 190, 0.24)' : 'rgba(94, 150, 255, 0.22)')
  halo.addColorStop(0.55, pink ? 'rgba(255, 90, 170, 0.09)' : 'rgba(70, 120, 240, 0.08)')
  halo.addColorStop(1, 'rgba(4, 6, 14, 0)')
  ctx.fillStyle = halo
  ctx.fillRect(0, 0, W, H)

  const aurora = ctx.createRadialGradient(190, 980, 20, 190, 980, 520)
  aurora.addColorStop(0, pink ? 'rgba(214, 130, 255, 0.13)' : 'rgba(90, 230, 170, 0.12)')
  aurora.addColorStop(1, 'rgba(4, 6, 14, 0)')
  ctx.fillStyle = aurora
  ctx.fillRect(0, 0, W, H)

  const rand = seeded(20251225)
  for (let i = 0; i < 170; i++) {
    const x = rand() * W
    const y = rand() * H
    const r = 0.6 + rand() * 1.7
    const a = 0.12 + rand() * 0.5
    ctx.fillStyle = pink
      ? `rgba(255, 226, 244, ${a.toFixed(3)})`
      : `rgba(226, 238, 255, ${a.toFixed(3)})`
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  for (let i = 0; i < 60; i++) {
    const x = rand() * W
    const y = rand() * H
    ctx.fillStyle = `rgba(255, 255, 255, ${(0.1 + rand() * 0.25).toFixed(3)})`
    ctx.beginPath()
    ctx.arc(x, y, 0.8 + rand() * 2.2, 0, Math.PI * 2)
    ctx.fill()
  }
}

function drawHeader(ctx: CanvasRenderingContext2D, pink: boolean): void {
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'

  ctx.save()
  ctx.font = `500 26px ${FONT}`
  ctx.fillStyle = pink ? 'rgba(255, 214, 234, 0.6)' : 'rgba(196, 214, 255, 0.55)'
  try {
    ctx.letterSpacing = '9px'
  } catch {
    /* 老浏览器忽略字距 */
  }
  ctx.fillText('MERRY CHRISTMAS', W / 2 + 4, 132)
  ctx.restore()
  try {
    ctx.letterSpacing = '0px'
  } catch {
    /* ignore */
  }

  ctx.save()
  ctx.font = `600 64px ${FONT}`
  ctx.fillStyle = pink ? '#fff2f9' : '#f4f7ff'
  ctx.shadowColor = pink ? 'rgba(255, 90, 170, 0.6)' : 'rgba(120, 170, 255, 0.55)'
  ctx.shadowBlur = 26
  ctx.fillText('有人送你一棵圣诞树', W / 2, 228)
  ctx.restore()

  const line = ctx.createLinearGradient(W / 2 - 130, 0, W / 2 + 130, 0)
  if (pink) {
    line.addColorStop(0, 'rgba(255, 183, 216, 0)')
    line.addColorStop(0.5, 'rgba(255, 183, 216, 0.9)')
    line.addColorStop(1, 'rgba(255, 183, 216, 0)')
  } else {
    line.addColorStop(0, 'rgba(255, 214, 130, 0)')
    line.addColorStop(0.5, 'rgba(255, 214, 130, 0.85)')
    line.addColorStop(1, 'rgba(255, 214, 130, 0)')
  }
  ctx.fillStyle = line
  ctx.fillRect(W / 2 - 130, 258, 260, 2)
}

function drawFooter(ctx: CanvasRenderingContext2D, qr: HTMLCanvasElement): void {
  const fade = ctx.createLinearGradient(0, 1568, 0, 1600)
  fade.addColorStop(0, 'rgba(255, 255, 255, 0)')
  fade.addColorStop(1, 'rgba(255, 255, 255, 0.14)')
  ctx.fillStyle = fade
  ctx.fillRect(72, 1568, W - 144, 2)

  const cardX = 72
  const cardY = 1636
  const card = 224
  ctx.save()
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)'
  ctx.shadowBlur = 30
  ctx.shadowOffsetY = 10
  ctx.fillStyle = '#fdfaf2'
  roundRect(ctx, cardX, cardY, card, card, 24)
  ctx.fill()
  ctx.restore()

  ctx.drawImage(qr, cardX + 20, cardY + 20, card - 40, card - 40)

  const textX = cardX + card + 44
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.font = `600 40px ${FONT}`
  ctx.fillStyle = '#ffffff'
  ctx.fillText('扫码看树', textX, cardY + 66)

  ctx.font = `400 24px ${FONT}`
  ctx.fillStyle = 'rgba(214, 228, 255, 0.6)'
  ctx.fillText('打开这棵树，看看它发光的样子', textX, cardY + 112)
  ctx.fillText('也可以把这张海报直接发给 TA', textX, cardY + 152)

  ctx.font = `600 24px ${FONT}`
  ctx.fillStyle = 'rgba(255, 214, 130, 0.9)'
  ctx.fillText('✦ 有人送你一棵圣诞树', textX, cardY + 202)
}

export interface PosterOptions {
  state: TreeState
  /** WebGL 拍的透明底树 PNG（dataURL） */
  tree: string
  /** 分享链接（二维码内容） */
  url: string
}

export async function buildPoster({ state, tree, url }: PosterOptions): Promise<string> {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas 2d unavailable')

  const pink = state.theme === 'pink'
  drawBackdrop(ctx, pink)
  drawHeader(ctx, pink)

  // 树：透明 PNG，按宽度等比缩放
  let treeBottom = 1200
  if (tree) {
    try {
      const img = await loadImage(tree)
      const maxW = 880
      const maxH = 1000
      const scale = Math.min(maxW / img.width, maxH / img.height)
      const tw = Math.round(img.width * scale)
      const th = Math.round(img.height * scale)
      const tx = Math.round((W - tw) / 2)
      const ty = 268
      const glow = ctx.createRadialGradient(W / 2, ty + th * 0.52, 30, W / 2, ty + th * 0.52, tw * 0.62)
      glow.addColorStop(0, pink ? 'rgba(255, 140, 200, 0.18)' : 'rgba(150, 200, 255, 0.16)')
      glow.addColorStop(1, 'rgba(4, 6, 14, 0)')
      ctx.fillStyle = glow
      ctx.fillRect(0, 200, W, th + 200)
      ctx.drawImage(img, tx, ty, tw, th)
      // 透明底粒子叠在深色海报上会显灰，叠加一层提亮
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      ctx.globalAlpha = 0.55
      ctx.drawImage(img, tx, ty, tw, th)
      ctx.restore()
      treeBottom = ty + th
    } catch {
      /* 树图失败就只留文字，不阻塞分享 */
    }
  }

  // 祝福文字
  ctx.textAlign = 'center'
  ctx.font = `600 48px ${FONT}`
  ctx.fillStyle = pink ? '#ffc9e4' : '#ffd79a'
  const to = (state.message.to || '你').slice(0, 16)
  const toY = treeBottom + 74
  ctx.fillText(`致 ${to}`, W / 2, toY)

  const message = (state.message.text || '').slice(0, 60)
  let bodyFont = 38
  let lines: string[] = []
  const maxWidth = 880
  for (const size of [40, 36, 32]) {
    bodyFont = size
    ctx.font = `400 ${size}px ${FONT}`
    lines = wrapBalanced(ctx, message, maxWidth, 3)
    if (lines.length <= 3) break
  }
  lines = lines.slice(0, 3)

  ctx.fillStyle = pink ? 'rgba(255, 238, 246, 0.94)' : 'rgba(238, 244, 255, 0.92)'
  ctx.font = `400 ${bodyFont}px ${FONT}`
  const lineHeight = Math.round(bodyFont * 1.55)
  const bodyTop = toY + 66
  lines.forEach((line, i) => ctx.fillText(line, W / 2, bodyTop + i * lineHeight))

  const signY = bodyTop + (lines.length - 1) * lineHeight + 66
  ctx.textAlign = 'right'
  ctx.font = `400 34px ${FONT}`
  ctx.fillStyle = pink ? 'rgba(255, 208, 232, 0.66)' : 'rgba(200, 216, 255, 0.62)'
  ctx.fillText(`—— ${(state.message.from || '我').slice(0, 16)}`, W - 96, signY)

  // 二维码
  const qr = document.createElement('canvas')
  await QRCode.toCanvas(qr, url, {
    width: 480,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: { dark: '#0a1024', light: '#fdfaf2' },
  })
  drawFooter(ctx, qr)

  return canvas.toDataURL('image/jpeg', 0.92)
}