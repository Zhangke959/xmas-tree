import { useEffect, useRef } from 'react'
import type { SnowLevel } from '../state/schema'

interface Flake {
  x: number
  y: number
  r: number
  vy: number
  vx: number
  o: number
  phase: number
}

export default function Snow({ level }: { level: SnowLevel }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (level === 'none') return
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = Math.min(2, window.devicePixelRatio || 1)
    let w = 0
    let h = 0
    let raf = 0
    let flakes: Flake[] = []
    const count = level === 'heavy' ? 150 : 64

    const spawn = (anywhere: boolean): Flake => ({
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : -12,
      r: 0.8 + Math.random() * 2.1,
      vy: 0.2 + Math.random() * 0.75,
      vx: -0.18 + Math.random() * 0.36,
      o: 0.3 + Math.random() * 0.6,
      phase: Math.random() * Math.PI * 2,
    })

    const resize = () => {
      w = canvas.clientWidth
      h = canvas.clientHeight
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      flakes = Array.from({ length: count }, () => spawn(true))
    }

    resize()
    window.addEventListener('resize', resize)

    let t = 0
    const tick = () => {
      t += 0.016
      ctx.clearRect(0, 0, w, h)
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i]
        f.y += f.vy
        f.x += f.vx + Math.sin(t + f.phase) * 0.25
        if (f.y > h + 10) flakes[i] = spawn(false)
        if (f.x < -10) f.x = w + 10
        if (f.x > w + 10) f.x = -10
        ctx.beginPath()
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(255,255,255,${f.o})`
        ctx.fill()
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [level])

  if (level === 'none') return null
  return <canvas ref={ref} className="snow" aria-hidden />
}