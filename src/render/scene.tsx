import { memo } from 'react'
import type { TreeState } from '../state/schema'

type SceneState = TreeState['scene']

function SnowForest() {
  return (
    <svg className="scene-svg" viewBox="0 0 400 760" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="sfSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f8efdb" />
          <stop offset="0.55" stopColor="#efe9d8" />
          <stop offset="1" stopColor="#dfe9e1" />
        </linearGradient>
        <radialGradient id="sfSun" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff8e6" stopOpacity="0.95" />
          <stop offset="0.6" stopColor="#ffeccb" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ffeccb" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="sfGround" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fbf7ee" />
          <stop offset="1" stopColor="#ececdf" />
        </linearGradient>
      </defs>
      <rect width="400" height="760" fill="url(#sfSky)" />
      <circle cx="300" cy="140" r="120" fill="url(#sfSun)" />
      {/* 远山 */}
      <path d="M0 520 Q70 470 150 505 T300 495 T400 515 L400 760 L0 760 Z" fill="#cdd9cd" opacity="0.55" />
      {/* 远景树 */}
      <g fill="#93ab9b" opacity="0.5">
        {[30, 78, 120, 330, 370].map((x, i) => (
          <g key={i} transform={`translate(${x} ${500 - (i % 3) * 14})`}>
            <path d="M0 0 L-22 56 L22 56 Z" />
            <path d="M0 -18 L-17 30 L17 30 Z" />
          </g>
        ))}
      </g>
      {/* 近景树 */}
      <g fill="#75907f" opacity="0.75">
        {[16, 62, 348, 392].map((x, i) => (
          <g key={i} transform={`translate(${x} ${560 - (i % 2) * 20})`}>
            <rect x="-3" y="40" width="6" height="30" fill="#6b5946" />
            <path d="M0 -30 L-26 50 L26 50 Z" />
            <path d="M0 -52 L-20 8 L20 8 Z" />
          </g>
        ))}
      </g>
      {/* 雪地 */}
      <path d="M-10 640 Q80 600 190 625 T410 615 L410 770 L-10 770 Z" fill="url(#sfGround)" />
      <ellipse cx="120" cy="670" rx="90" ry="18" fill="#ffffff" opacity="0.7" />
      <ellipse cx="300" cy="700" rx="110" ry="22" fill="#ffffff" opacity="0.5" />
    </svg>
  )
}

function CozyRoom() {
  return (
    <svg className="scene-svg" viewBox="0 0 400 760" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="crWall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f4e0c6" />
          <stop offset="1" stopColor="#e9cfae" />
        </linearGradient>
        <linearGradient id="crNight" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1d3247" />
          <stop offset="1" stopColor="#2f4a5c" />
        </linearGradient>
        <radialGradient id="crLamp" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffd9a0" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ffd9a0" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="400" height="760" fill="url(#crWall)" />
      {/* 地板 */}
      <rect y="690" width="400" height="70" fill="#c8a276" />
      <rect y="686" width="400" height="6" fill="#b08a5f" opacity="0.8" />
      {/* 窗 */}
      <g transform="translate(258 120)">
        <rect x="-58" y="-70" width="116" height="150" rx="6" fill="#f8efdd" />
        <rect x="-50" y="-62" width="100" height="134" fill="url(#crNight)" />
        <g fill="#fff" opacity="0.85">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <circle key={i} cx={-40 + i * 16} cy={-40 + (i % 3) * 30} r={1.6} />
          ))}
        </g>
        <path d="M-50 46 Q-10 30 50 44 L50 72 L-50 72 Z" fill="#e8eef0" opacity="0.9" />
        <rect x="-2" y="-62" width="4" height="134" fill="#f8efdd" />
        <rect x="-50" y="-2" width="100" height="4" fill="#f8efdd" />
        {/* 窗帘 */}
        <path d="M-64 -74 L-38 -74 L-30 80 L-62 80 Z" fill="#d9a98b" opacity="0.9" />
        <path d="M64 -74 L38 -74 L30 80 L62 80 Z" fill="#d9a98b" opacity="0.9" />
      </g>
      {/* 灯光 */}
      <circle cx="70" cy="300" r="150" fill="url(#crLamp)" opacity="0.55" />
      {/* 挂画 */}
      <g transform="translate(76 160)">
        <rect x="-30" y="-38" width="60" height="76" rx="3" fill="#f8efdd" stroke="#c9a97f" />
        <rect x="-24" y="-32" width="48" height="64" fill="#e7d9c0" />
        <circle cx="0" cy="-6" r="12" fill="#c98a6a" opacity="0.7" />
      </g>
    </svg>
  )
}

function Aurora() {
  return (
    <svg className="scene-svg" viewBox="0 0 400 760" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="auSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#081b26" />
          <stop offset="0.6" stopColor="#0f2e39" />
          <stop offset="1" stopColor="#173c44" />
        </linearGradient>
        <linearGradient id="auRibbon" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#5fe3b0" stopOpacity="0" />
          <stop offset="0.45" stopColor="#63e6bb" stopOpacity="0.55" />
          <stop offset="0.75" stopColor="#7fd8ff" stopOpacity="0.4" />
          <stop offset="1" stopColor="#7fd8ff" stopOpacity="0" />
        </linearGradient>
        <filter id="auBlur" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
      </defs>
      <rect width="400" height="760" fill="url(#auSky)" />
      <g filter="url(#auBlur)">
        <path d="M-20 150 Q110 60 200 170 T420 130 L420 250 Q300 320 200 250 T-20 280 Z" fill="url(#auRibbon)" />
        <path d="M-20 300 Q120 220 210 320 T420 280 L420 380 Q310 440 200 380 T-20 420 Z" fill="url(#auRibbon)" opacity="0.7" />
      </g>
      <g fill="#fff" opacity="0.7">
        {Array.from({ length: 40 }).map((_, i) => (
          <circle key={i} cx={(i * 97) % 400} cy={(i * 61) % 420} r={i % 5 === 0 ? 1.4 : 0.8} opacity={0.4 + (i % 4) * 0.12} />
        ))}
      </g>
      <path d="M0 600 Q90 560 200 585 T400 570 L400 760 L0 760 Z" fill="#e8f1ea" opacity="0.92" />
    </svg>
  )
}

function Starry() {
  return (
    <svg className="scene-svg" viewBox="0 0 400 760" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="stSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0a1626" />
          <stop offset="0.65" stopColor="#122a43" />
          <stop offset="1" stopColor="#1c3550" />
        </linearGradient>
        <radialGradient id="stMoon" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff6d8" />
          <stop offset="0.5" stopColor="#ffeeb8" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffeeb8" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="400" height="760" fill="url(#stSky)" />
      <circle cx="316" cy="120" r="90" fill="url(#stMoon)" opacity="0.7" />
      <circle cx="316" cy="120" r="26" fill="#fff3cf" />
      <g fill="#fff">
        {Array.from({ length: 70 }).map((_, i) => (
          <circle
            key={i}
            cx={(i * 137) % 400}
            cy={(i * 83) % 520}
            r={i % 7 === 0 ? 1.5 : 0.7}
            opacity={0.25 + ((i * 7) % 10) / 14}
          />
        ))}
      </g>
      <path d="M0 610 Q80 560 190 590 T400 575 L400 760 L0 760 Z" fill="#f2f6ef" opacity="0.94" />
    </svg>
  )
}

function Pure() {
  return (
    <svg className="scene-svg" viewBox="0 0 400 760" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="puBg" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#fbf5e8" />
          <stop offset="0.6" stopColor="#f4ecda" />
          <stop offset="1" stopColor="#eee4cf" />
        </linearGradient>
        <radialGradient id="puLight" cx="0.42" cy="0.3" r="0.6">
          <stop offset="0" stopColor="#fffdf6" stopOpacity="0.9" />
          <stop offset="1" stopColor="#fffdf6" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="400" height="760" fill="url(#puBg)" />
      <rect width="400" height="760" fill="url(#puLight)" />
      <g stroke="#d8c9ac" strokeWidth="1" opacity="0.35">
        <path d="M30 120 h120" />
        <path d="M30 128 h84" />
        <circle cx="352" cy="640" r="34" fill="none" />
      </g>
    </svg>
  )
}

function SceneInner({ scene }: { scene: SceneState }) {
  const art = (() => {
    switch (scene.bg) {
      case 'cozyroom':
        return <CozyRoom />
      case 'aurora':
        return <Aurora />
      case 'starry':
        return <Starry />
      case 'pure':
        return <Pure />
      default:
        return <SnowForest />
    }
  })()
  return (
    <div className={`scene scene-${scene.bg}`}>
      {art}
      <div className="scene-grain" />
      <div className="scene-vignette" />
    </div>
  )
}

export const Scene = memo(SceneInner)