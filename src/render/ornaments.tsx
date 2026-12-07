import { memo } from 'react'
import type { Ornament } from '../state/schema'

interface Props {
  ornament: Ornament
  index: number
  interactive?: boolean
  onPointerDown?: (e: React.PointerEvent, o: Ornament) => void
  onDoubleClick?: (o: Ornament) => void
}

const STRING = (y2: number) => (
  <line x1={0} y1={-18} x2={0} y2={y2} stroke="#7a6a58" strokeWidth={1} opacity={0.55} />
)

function starPoints(outer: number, inner: number): string {
  const pts: string[] = []
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner
    const a = (Math.PI / 5) * i - Math.PI / 2
    pts.push(`${(Math.cos(a) * r).toFixed(2)},${(Math.sin(a) * r).toFixed(2)}`)
  }
  return pts.join(' ')
}

function Body({ kind, color }: { kind: Ornament['kind']; color: string }) {
  switch (kind) {
    case 'bauble':
      return (
        <g>
          {STRING(0)}
          <rect x={-3} y={-2} width={6} height={5} rx={1} fill="#c9a35b" />
          <circle cx={0} cy={12} r={11.5} fill={color} />
          <circle cx={0} cy={12} r={11.5} fill="url(#baubleShade)" />
          <ellipse cx={-3.8} cy={7.6} rx={3.4} ry={2.3} fill="#fff" opacity={0.5} />
          <circle cx={0} cy={12} r={11.5} fill="none" stroke="#000" strokeOpacity={0.13} />
        </g>
      )
    case 'bell':
      return (
        <g>
          {STRING(-2)}
          <path d="M-9 12 Q-10 0 0 -2 Q10 0 9 12 Z" fill={color} />
          <path d="M-9 12 Q-10 0 0 -2 Q10 0 9 12 Z" fill="url(#bellShade)" />
          <rect x={-10} y={11} width={20} height={3} rx={1.5} fill="#a9803c" />
          <circle cx={0} cy={16} r={2.6} fill="#8a6a3b" />
          <path d="M-3 1 Q0 -1 3 1" stroke="#fff" strokeWidth={1} opacity={0.5} fill="none" />
        </g>
      )
    case 'cane':
      return (
        <g>
          {STRING(-8)}
          <path
            d="M2 -8 Q-12 -8 -12 6 Q-12 19 2 19 Q13 19 13 9"
            fill="none"
            stroke={color}
            strokeWidth={6}
            strokeLinecap="round"
          />
          <path
            d="M2 -8 Q-12 -8 -12 6 Q-12 19 2 19 Q13 19 13 9"
            fill="none"
            stroke="#f8f1e0"
            strokeWidth={6}
            strokeLinecap="round"
            strokeDasharray="4 6"
            opacity={0.95}
          />
        </g>
      )
    case 'gift':
      return (
        <g>
          {STRING(-2)}
          <rect x={-11} y={0} width={22} height={17} rx={2} fill={color} />
          <rect x={-11} y={6.5} width={22} height={4} fill="#f6ecd6" opacity={0.9} />
          <rect x={-2.2} y={0} width={4.4} height={17} fill="#f6ecd6" opacity={0.9} />
          <path d="M0 0 Q-8 -8 -3 -2 M0 0 Q8 -8 3 -2" stroke="#c9a35b" strokeWidth={2} fill="none" />
        </g>
      )
    case 'cookie':
      return (
        <g>
          {STRING(-2)}
          <circle cx={0} cy={10} r={11} fill="#b5794a" />
          <circle cx={0} cy={10} r={11} fill="none" stroke="#8a552f" strokeWidth={1.2} />
          <circle cx={-3.5} cy={7} r={1.3} fill="#4a2c18" />
          <circle cx={3.5} cy={7} r={1.3} fill="#4a2c18" />
          <path d="M-3.5 13 Q0 15.5 3.5 13" stroke="#4a2c18" strokeWidth={1.2} fill="none" strokeLinecap="round" />
          <circle cx={-7} cy={-1} r={2.4} fill="#f3e2c6" />
          <circle cx={7} cy={-1} r={2.4} fill="#f3e2c6" />
        </g>
      )
    case 'snowflake':
      return (
        <g>
          {STRING(-6)}
          <g transform="translate(0 6)" stroke={color} strokeWidth={1.7} strokeLinecap="round">
            {[0, 60, 120, 180, 240, 300].map((a) => (
              <g key={a} transform={`rotate(${a})`}>
                <line x1={0} y1={0} x2={0} y2={-11} />
                <line x1={0} y1={-6} x2={-3.2} y2={-9} />
                <line x1={0} y1={-6} x2={3.2} y2={-9} />
              </g>
            ))}
          </g>
        </g>
      )
    case 'light':
      return (
        <g style={{ mixBlendMode: 'screen' }}>
          <circle cy={5} r={13} fill={color} opacity={0.45} />
          <circle cy={5} r={7.5} fill={color} opacity={0.75} />
          <circle cy={5} r={3.6} fill="#fff8e6" />
        </g>
      )
    case 'star':
      return (
        <g>
          {STRING(-4)}
          <g transform="translate(0 6)">
            <circle r={12} fill={color} opacity={0.22} />
            <polygon points={starPoints(10, 4.4)} fill={color} />
            <polygon points={starPoints(10, 4.4)} fill="url(#bellShade)" />
          </g>
        </g>
      )
  }
}

function OrnamentViewInner({ ornament, index, interactive, onPointerDown, onDoubleClick }: Props) {
  const x = ornament.x * 400
  const y = ornament.y * 520
  return (
    <g
      transform={`translate(${x} ${y})`}
      className={interactive ? 'orn orn-interactive' : 'orn'}
      style={{ animationDelay: `${(index % 7) * 0.35}s` }}
      onPointerDown={interactive ? (e) => onPointerDown?.(e, ornament) : undefined}
      onDoubleClick={interactive ? () => onDoubleClick?.(ornament) : undefined}
    >
      <Body kind={ornament.kind} color={ornament.color} />
    </g>
  )
}

export const OrnamentView = memo(OrnamentViewInner)

export function OrnamentIcon({ kind, color }: { kind: Ornament['kind']; color: string }) {
  return (
    <svg viewBox="-22 -24 44 52" className="orn-icon" aria-hidden>
      <Body kind={kind} color={color} />
    </svg>
  )
}