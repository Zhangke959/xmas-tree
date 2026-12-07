import { useMemo, useRef } from 'react'
import type { Ornament, TreeState } from '../state/schema'
import { OrnamentView } from './ornaments'

const W = 400
const H = 520
const CX = 200
const APEX = 72
const BASE = 456
const HALF = 152

function mulberry32(a: number) {
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function smoothClosed(pts: [number, number][]): string {
  const n = pts.length
  let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n]
    const p1 = pts[i]
    const p2 = pts[(i + 1) % n]
    const p3 = pts[(i + 2) % n]
    const c1x = p1[0] + (p2[0] - p0[0]) / 6
    const c1y = p1[1] + (p2[1] - p0[1]) / 6
    const c2x = p2[0] - (p3[0] - p1[0]) / 6
    const c2y = p2[1] - (p3[1] - p1[1]) / 6
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`
  }
  return `${d} Z`
}

function tierOutline(apexY: number, baseY: number, half: number, seed: number): string {
  const rnd = mulberry32(seed)
  const pts: [number, number][] = []
  pts.push([CX + (rnd() - 0.5) * 4, apexY])
  for (let i = 1; i <= 5; i++) {
    const t = i / 5
    pts.push([
      CX - half * t + (rnd() - 0.5) * 9,
      apexY + (baseY - apexY) * t + (rnd() - 0.5) * 7,
    ])
  }
  const segs = 6
  const bottomY = baseY + 8
  for (let i = 1; i < segs; i++) {
    const t = i / segs
    pts.push([CX - half + 2 * half * t, bottomY + (i % 2 === 0 ? -7 : 11)])
  }
  for (let i = 5; i >= 1; i--) {
    const t = i / 5
    pts.push([
      CX + half * t + (rnd() - 0.5) * 9,
      apexY + (baseY - apexY) * t + (rnd() - 0.5) * 7,
    ])
  }
  return smoothClosed(pts)
}

const TIERS = [
  { apexY: 222, baseY: 456, half: 152, seed: 11, fill: 'url(#pineB)', strokeOpacity: 0.18 },
  { apexY: 148, baseY: 352, half: 124, seed: 23, fill: 'url(#pineM)', strokeOpacity: 0.16 },
  { apexY: 74, baseY: 254, half: 94, seed: 37, fill: 'url(#pineT)', strokeOpacity: 0.14 },
]

const TIER_PATHS = TIERS.map((t) => tierOutline(t.apexY, t.baseY, t.half, t.seed))

const LIGHTS = (() => {
  const out: { x: number; y: number; delay: number; r: number }[] = []
  const n = 36
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1)
    const y = 104 + t * 330
    const halfAt = Math.max(8, ((y - APEX) / (BASE - APEX)) * HALF * 0.92)
    const angle = i * 0.95
    out.push({
      x: CX + Math.sin(angle) * halfAt,
      y,
      delay: (i % 6) * 0.35,
      r: 2.2 + (i % 3) * 0.5,
    })
  }
  return out
})()

function clampToTree(x: number, y: number) {
  const top = 86
  const bottom = 468
  y = Math.max(top, Math.min(bottom, y))
  const t = Math.min(1, Math.max(0, (y - APEX) / (BASE - APEX)))
  const halfAt = 24 + t * (HALF - 24)
  x = Math.max(CX - halfAt, Math.min(CX + halfAt, x))
  return { x, y }
}

interface TreeProps {
  state: TreeState
  mode: 'edit' | 'view'
  onMove?: (id: string, x: number, y: number) => void
  onRemove?: (id: string) => void
  entrance?: boolean
}

const STAR_POINTS = (() => {
  const pts: string[] = []
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 17 : 7
    const a = (Math.PI / 5) * i - Math.PI / 2
    pts.push(`${(Math.cos(a) * r).toFixed(2)},${(Math.sin(a) * r).toFixed(2)}`)
  }
  return pts.join(' ')
})()

export default function Tree({ state, mode, onMove, onRemove, entrance }: TreeProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const dragRef = useRef<{ id: string } | null>(null)

  const style = state.tree.style
  const isLine = style === 'line'
  const isNeon = style === 'neon'
  const isCandy = style === 'candy'

  const lightColor = isNeon ? '#7ef0ff' : isCandy ? '#ffd9e4' : '#ffe0a3'

  const toVB = (clientX: number, clientY: number) => {
    const svg = svgRef.current
    if (!svg) return { x: 0, y: 0 }
    const pt = svg.createSVGPoint()
    pt.x = clientX
    pt.y = clientY
    const ctm = svg.getScreenCTM()
    if (!ctm) return { x: 0, y: 0 }
    const p = pt.matrixTransform(ctm.inverse())
    return { x: p.x, y: p.y }
  }

  const handleDown = (e: React.PointerEvent, o: Ornament) => {
    if (mode !== 'edit') return
    e.preventDefault()
    e.stopPropagation()
    dragRef.current = { id: o.id }
    ;(e.currentTarget as Element).setPointerCapture?.(e.pointerId)
  }

  const handleMove = (e: React.PointerEvent) => {
    if (!dragRef.current || !onMove) return
    const p = toVB(e.clientX, e.clientY)
    const c = clampToTree(p.x, p.y)
    onMove(dragRef.current.id, c.x / W, c.y / H)
  }

  const handleUp = () => {
    dragRef.current = null
  }

  const classes = useMemo(() => {
    const list = ['tree-svg']
    if (mode === 'edit') list.push('tree-edit')
    if (entrance) list.push('tree-enter')
    return list.join(' ')
  }, [mode, entrance])

  return (
    <div className="tree-wrap" style={{ transform: `scale(${state.tree.size})` }}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className={classes}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        onPointerCancel={handleUp}
      >
        <defs>
          <linearGradient id="pineT" x1="0" y1="0" x2="0.2" y2="1">
            <stop offset="0" stopColor={isCandy ? '#f0b9c5' : isNeon ? '#1b3a44' : '#5f957f'} />
            <stop offset="1" stopColor={isCandy ? '#d98fa1' : isNeon ? '#0d2029' : '#2f5b4d'} />
          </linearGradient>
          <linearGradient id="pineM" x1="0" y1="0" x2="0.25" y2="1">
            <stop offset="0" stopColor={isCandy ? '#eaa9b8' : isNeon ? '#163039' : '#4c8070'} />
            <stop offset="1" stopColor={isCandy ? '#cf8396' : isNeon ? '#0a1a22' : '#274d42'} />
          </linearGradient>
          <linearGradient id="pineB" x1="0" y1="0" x2="0.3" y2="1">
            <stop offset="0" stopColor={isCandy ? '#e29aac' : isNeon ? '#12272f' : '#437463'} />
            <stop offset="1" stopColor={isCandy ? '#c4768b' : isNeon ? '#081520' : '#1f4038'} />
          </linearGradient>
          <radialGradient id="baubleShade" cx="0.35" cy="0.3" r="0.75">
            <stop offset="0" stopColor="#fff" stopOpacity="0.28" />
            <stop offset="0.55" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity="0.22" />
          </radialGradient>
          <linearGradient id="bellShade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.3" />
            <stop offset="1" stopColor="#000" stopOpacity="0.18" />
          </linearGradient>
          <linearGradient id="trunkGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#6b4a34" />
            <stop offset="0.5" stopColor="#8a6247" />
            <stop offset="1" stopColor="#5c3f2c" />
          </linearGradient>
          <filter id="wc" x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.018 0.042"
              numOctaves={3}
              seed={9}
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale={6}
              xChannelSelector="R"
              yChannelSelector="G"
              result="disp"
            />
            <feGaussianBlur in="disp" stdDeviation="0.5" />
          </filter>
          <filter id="softGlow" x="-120%" y="-120%" width="340%" height="340%">
            <feGaussianBlur stdDeviation="7" />
          </filter>
          <filter id="lightGlow" x="-200%" y="-200%" width="500%" height="500%">
            <feGaussianBlur stdDeviation="3.5" />
          </filter>
          <radialGradient id="groundShadow" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#3a2f26" stopOpacity="0.28" />
            <stop offset="1" stopColor="#3a2f26" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* 地面阴影 */}
        <ellipse cx={CX} cy={496} rx={118} ry={16} fill="url(#groundShadow)" />

        <g className="tree-body">
          {/* 树干 */}
          <path
            d="M186 432 L186 490 Q200 496 214 490 L214 432 Z"
            fill="url(#trunkGrad)"
            opacity={isLine ? 0 : 1}
          />
          {isLine && (
            <path
              d="M186 432 L186 490 Q200 496 214 490 L214 432"
              fill="none"
              stroke="#46705f"
              strokeWidth={2}
            />
          )}

          {/* 三层树冠 */}
          <g filter={isLine ? undefined : 'url(#wc)'}>
            {TIER_PATHS.map((d, i) => (
              <g key={i}>
                <path
                  d={d}
                  fill={isLine ? 'none' : TIERS[i].fill}
                  stroke={isLine ? '#46705f' : isNeon ? '#5fe0e6' : '#22463c'}
                  strokeOpacity={isLine ? 0.9 : isNeon ? 0.45 : TIERS[i].strokeOpacity}
                  strokeWidth={isLine ? 2.2 : 2}
                />
                {!isLine && (
                  <path
                    d={d}
                    fill="none"
                    stroke={isNeon ? '#8cf6ff' : '#f7f0e0'}
                    strokeOpacity={isNeon ? 0.12 : 0.1}
                    strokeWidth={6}
                  />
                )}
              </g>
            ))}
          </g>

          {/* 水彩晕染 */}
          {!isLine && (
            <g opacity={0.5} filter="url(#wc)">
              <ellipse
                cx={150}
                cy={330}
                rx={52}
                ry={26}
                fill={isCandy ? '#a8566a' : isNeon ? '#1d5f6b' : '#2e5a4c'}
                opacity={isCandy ? 0.16 : 0.25}
              />
              <ellipse
                cx={258}
                cy={286}
                rx={40}
                ry={20}
                fill={isCandy ? '#a8566a' : isNeon ? '#1d5f6b' : '#2e5a4c'}
                opacity={isCandy ? 0.12 : 0.18}
              />
            </g>
          )}

          {/* 灯串 */}
          {!isLine && (
            <g>
              {LIGHTS.map((l, i) => (
                <g key={i} className="twinkle" style={{ animationDelay: `${l.delay}s` }}>
                  <circle cx={l.x} cy={l.y} r={l.r * 3} fill={lightColor} opacity={0.16} filter="url(#lightGlow)" />
                  <circle cx={l.x} cy={l.y} r={l.r} fill={lightColor} />
                  <circle cx={l.x} cy={l.y} r={l.r * 0.45} fill="#fffdf2" opacity={0.9} />
                </g>
              ))}
            </g>
          )}

          {/* 挂饰 */}
          <g className="ornaments">
            {state.ornaments.map((o, i) => (
              <OrnamentView
                key={o.id}
                ornament={o}
                index={i}
                interactive={mode === 'edit'}
                onPointerDown={handleDown}
                onDoubleClick={mode === 'edit' ? (orn) => onRemove?.(orn.id) : undefined}
              />
            ))}
          </g>

          {/* 树顶 */}
          {state.tree.topper === 'star' && (
            <g className="topper" transform="translate(200 58)">
              <circle r={40} fill="#ffe9b0" opacity={0.45} filter="url(#softGlow)" />
              <circle r={22} fill="#ffd67e" opacity={0.35} filter="url(#softGlow)" />
              <polygon points={STAR_POINTS} fill="#f0c05a" stroke="#c99a36" strokeWidth={1} />
              <polygon points={STAR_POINTS} fill="url(#bellShade)" />
            </g>
          )}
          {state.tree.topper === 'angel' && (
            <g className="topper" transform="translate(200 54)">
              <circle r={34} fill="#fff4d8" opacity={0.5} filter="url(#softGlow)" />
              <ellipse cx={-14} cy={6} rx={9} ry={16} fill="#fdf6e6" transform="rotate(-18 -14 6)" />
              <ellipse cx={14} cy={6} rx={9} ry={16} fill="#fdf6e6" transform="rotate(18 14 6)" />
              <path d="M0 -8 Q10 2 8 16 Q0 22 -8 16 Q-10 2 0 -8 Z" fill="#f7f0e0" stroke="#d9c9a8" />
              <circle cx={0} cy={-12} r={7} fill="#f2dcb8" />
            </g>
          )}
        </g>
      </svg>
    </div>
  )
}