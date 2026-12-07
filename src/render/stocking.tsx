import type { TreeState } from '../state/schema'
import { STOCKING_SKINS } from '../state/schema'

interface Props {
  stocking: TreeState['stocking']
  interactive?: boolean
  onClick?: () => void
  opened?: boolean
}

export default function Stocking({ stocking, interactive, onClick, opened }: Props) {
  const skin = STOCKING_SKINS.find((s) => s.id === stocking.skin) ?? STOCKING_SKINS[0]
  return (
    <div
      className={`stocking ${interactive ? 'stocking-live' : ''} ${opened ? 'stocking-opened' : ''}`}
      onClick={interactive ? onClick : undefined}
      role={interactive ? 'button' : undefined}
      aria-label={interactive ? '打开圣诞袜里的礼物' : undefined}
    >
      <svg viewBox="0 0 120 150" className="stocking-svg">
        <defs>
          <linearGradient id={`sockBody-${skin.id}`} x1="0" y1="0" x2="0.6" y2="1">
            <stop offset="0" stopColor={skin.body} />
            <stop offset="1" stopColor={skin.body} stopOpacity="0.82" />
          </linearGradient>
        </defs>
        {/* 绳子与钉子 */}
        <circle cx="60" cy="6" r="3.4" fill="#8a7a62" />
        <path d="M60 9 L60 20" stroke="#8a7a62" strokeWidth="1.6" />
        {/* 袜筒 */}
        <path
          d="M36 20 L84 20 L84 92 Q84 104 96 108 Q110 113 106 126 Q102 137 86 133 L44 122 Q30 118 32 104 Z"
          fill={`url(#sockBody-${skin.id})`}
        />
        {/* 袜跟 */}
        <path d="M84 78 Q96 84 96 104 L84 108 Z" fill="#000" opacity="0.08" />
        {/* 袜口 */}
        <rect x="32" y="14" width="56" height="16" rx="6" fill={skin.cuff} />
        <rect x="32" y="14" width="56" height="16" rx="6" fill="none" stroke={skin.trim} strokeWidth="1.4" />
        {/* 雪花装饰 */}
        <g transform="translate(56 62)" stroke={skin.trim} strokeWidth="2" strokeLinecap="round" opacity="0.95">
          <line x1="0" y1="-11" x2="0" y2="11" />
          <line x1="-9.5" y1="-5.5" x2="9.5" y2="5.5" />
          <line x1="-9.5" y1="5.5" x2="9.5" y2="-5.5" />
          <circle r="2.4" fill={skin.trim} stroke="none" />
        </g>
        {/* 袜尖 */}
        <ellipse cx="99" cy="120" rx="8" ry="9" fill={skin.trim} opacity="0.5" />
      </svg>
    </div>
  )
}