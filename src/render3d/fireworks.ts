import * as THREE from 'three'

type ShapeName = 'heart' | 'star' | 'snowflake' | 'apple' | 'stocking' | 'bell' | '2026'

const SHAPES: ShapeName[] = ['heart', 'star', 'snowflake', 'apple', 'stocking', 'bell', '2026']

const COLORS = ['#ff6fb8', '#ffd166', '#7ef0c6', '#a986ff', '#ffffff', '#ff8f8f', '#7fd4ff', '#ff9fd4']

const POOL = 6
const START_AT = 6.8

function rng(seed: number) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

function shapeCanvas(shape: ShapeName): HTMLCanvasElement {
  const size = 220
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, size, size)
  ctx.fillStyle = '#fff'
  ctx.strokeStyle = '#fff'
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const c = size / 2

  if (shape === 'heart') {
    ctx.beginPath()
    for (let i = 0; i <= 220; i++) {
      const a = (i / 220) * Math.PI * 2
      const x = 16 * Math.pow(Math.sin(a), 3)
      const y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)
      const px = c + x * 3.6
      const py = c - y * 3.4 - 8
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.closePath()
    ctx.fill()
  } else if (shape === 'star') {
    ctx.beginPath()
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 92 : 40
      const a = -Math.PI / 2 + (i * Math.PI) / 5
      const px = c + Math.cos(a) * r
      const py = c + Math.sin(a) * r
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.closePath()
    ctx.fill()
  } else if (shape === 'snowflake') {
    ctx.lineWidth = 7
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6
      ctx.beginPath()
      ctx.moveTo(c, c)
      ctx.lineTo(c + Math.cos(a) * 94, c + Math.sin(a) * 94)
      ctx.stroke()
      for (const f of [0.42, 0.68]) {
        const bx = c + Math.cos(a) * 94 * f
        const by = c + Math.sin(a) * 94 * f
        for (const side of [-1, 1]) {
          ctx.beginPath()
          ctx.moveTo(bx, by)
          ctx.lineTo(bx + Math.cos(a + side * 0.7) * 30, by + Math.sin(a + side * 0.7) * 30)
          ctx.stroke()
        }
      }
    }
  } else if (shape === 'apple') {
    ctx.beginPath()
    ctx.arc(c, c + 16, 66, 0, Math.PI * 2)
    ctx.fill()
    ctx.lineWidth = 8
    ctx.beginPath()
    ctx.moveTo(c + 4, c - 50)
    ctx.quadraticCurveTo(c + 10, c - 92, c + 26, c - 96)
    ctx.stroke()
    ctx.beginPath()
    ctx.ellipse(c + 44, c - 82, 26, 13, -0.5, 0, Math.PI * 2)
    ctx.fill()
  } else if (shape === 'stocking') {
    ctx.beginPath()
    ctx.moveTo(c - 44, c - 96)
    ctx.lineTo(c + 34, c - 96)
    ctx.lineTo(c + 34, c + 20)
    ctx.quadraticCurveTo(c + 96, c + 52, c + 68, c + 96)
    ctx.lineTo(c - 24, c + 96)
    ctx.quadraticCurveTo(c - 60, c + 66, c - 44, c + 10)
    ctx.closePath()
    ctx.fill()
  } else if (shape === 'bell') {
    ctx.beginPath()
    ctx.moveTo(c - 26, c - 78)
    ctx.quadraticCurveTo(c, c - 104, c + 26, c - 78)
    ctx.quadraticCurveTo(c + 34, c - 10, c + 74, c + 46)
    ctx.quadraticCurveTo(c + 76, c + 64, c + 52, c + 64)
    ctx.lineTo(c - 52, c + 64)
    ctx.quadraticCurveTo(c - 76, c + 64, c - 74, c + 46)
    ctx.quadraticCurveTo(c - 34, c - 10, c - 26, c - 78)
    ctx.closePath()
    ctx.fill()
    ctx.beginPath()
    ctx.arc(c, c + 84, 16, 0, Math.PI * 2)
    ctx.fill()
  } else {
    ctx.font = 'italic 900 118px "Arial Black", "Segoe UI", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('2026', c, c + 4)
  }

  return canvas
}

function sampleShape(shape: ShapeName, count: number, random: () => number): Float32Array {
  const canvas = shapeCanvas(shape)
  const size = canvas.width
  const data = canvas.getContext('2d')!.getImageData(0, 0, size, size).data
  const xs: number[] = []
  const ys: number[] = []
  for (let y = 0; y < size; y += 2) {
    for (let x = 0; x < size; x += 2) {
      if (data[(y * size + x) * 4 + 3] > 140) {
        xs.push(x)
        ys.push(y)
      }
    }
  }
  const out = new Float32Array(count * 3)
  const c = size / 2
  for (let i = 0; i < count; i++) {
    const k = Math.floor(random() * xs.length)
    out[i * 3] = (xs[k] - c) / c + (random() - 0.5) * 0.06
    out[i * 3 + 1] = -(ys[k] - c) / c + (random() - 0.5) * 0.06
    out[i * 3 + 2] = (random() - 0.5) * 0.12
  }
  return out
}

interface Burst {
  points: THREE.Points
  material: THREE.ShaderMaterial
  time: number
  life: number
  scale: number
  spin: number
}

export interface Fireworks {
  group: THREE.Group
  update(t: number, pixelRatio: number): void
  dispose(): void
}

export function createFireworks(narrow: boolean): Fireworks {
  const group = new THREE.Group()
  const random = rng(987654321)
  const count = narrow ? 150 : 240
  const pool: Burst[] = []

  const vertex = /* glsl */ `
    attribute vec3 aDir;
    attribute float aSeed;
    uniform float uProgress;
    uniform float uScale;
    uniform float uSpin;
    uniform float uPixelRatio;
    varying float vSeed;
    varying float vAlpha;

    void main() {
      float e = clamp(uProgress, 0.0, 1.0);
      float grow = mix(0.3, 1.1, 1.0 - pow(1.0 - e, 3.0));
      vec3 p = aDir * uScale * grow;
      p.z += sin(e * 9.0 + aSeed * 6.28) * 0.22 * e;
      p.y += e * e * 0.8 - 0.1;
      float cs = cos(uSpin), sn = sin(uSpin);
      p.xy = vec2(p.x * cs - p.y * sn, p.x * sn + p.y * cs);
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_Position = projectionMatrix * mv;

      float sparkle = 0.7 + 0.3 * sin(e * 42.0 + aSeed * 26.0);
      gl_PointSize = (2.0 + 2.4 * aSeed) * uPixelRatio * 34.0 / max(2.0, -mv.z) * (1.0 - 0.28 * e) * sparkle;
      vAlpha = smoothstep(0.0, 0.06, e) * (1.0 - smoothstep(0.6, 1.0, e));
      vSeed = aSeed;
    }
  `

  const fragment = /* glsl */ `
    uniform vec3 uColorA;
    uniform vec3 uColorB;
    varying float vSeed;
    varying float vAlpha;
    void main() {
      vec2 c = gl_PointCoord - 0.5;
      float d = length(c);
      float a = smoothstep(0.5, 0.06, d);
      vec3 color = mix(uColorA, uColorB, vSeed) + vec3(0.4) * pow(max(0.0, 1.0 - d * 3.0), 3.0);
      if (vAlpha <= 0.002) discard;
      gl_FragColor = vec4(color, a * vAlpha);
    }
  `

  const makeMaterial = () =>
    new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms: {
        uProgress: { value: 1 },
        uScale: { value: 2.4 },
        uSpin: { value: 0 },
        uPixelRatio: { value: 1 },
        uColorA: { value: new THREE.Color('#ff6fb8') },
        uColorB: { value: new THREE.Color('#ffffff') },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })

  for (let i = 0; i < POOL; i++) {
    const material = makeMaterial()
    const points = new THREE.Points(new THREE.BufferGeometry(), material)
    points.frustumCulled = false
    points.visible = false
    group.add(points)
    pool.push({ points, material, time: -1, life: 1, scale: 2, spin: 0 })
  }

  const shapes = new Map<ShapeName, Float32Array>()
  const dirs = (shape: ShapeName) => {
    let arr = shapes.get(shape)
    if (!arr) {
      arr = sampleShape(shape, count, random)
      shapes.set(shape, arr)
    }
    return arr
  }

  let nextAt = START_AT

  function spawn(time: number) {
    let slot: Burst | null = null
    for (const burst of pool) {
      const p = (time - burst.time) / burst.life
      if (burst.time < 0 || p >= 1) {
        slot = burst
        break
      }
    }
    if (!slot) return false

    const shape = SHAPES[Math.floor(random() * SHAPES.length)]
    const above = random() < 0.4
    const x = above ? (random() - 0.5) * 5.2 : (random() < 0.5 ? -1 : 1) * (3.9 + random() * 1.1)
    const y = above ? 13.0 + random() * 2.6 : 6.4 + random() * 5.4
    const dir = dirs(shape)
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(dir.slice(), 3))
    geo.setAttribute('aDir', new THREE.BufferAttribute(dir.slice(), 3))
    const seeds = new Float32Array(count)
    for (let i = 0; i < count; i++) seeds[i] = random()
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1))
    slot.points.geometry.dispose()
    slot.points.geometry = geo
    slot.points.position.set(x, y, (random() - 0.5) * 3.2)
    slot.points.visible = true
    slot.time = time
    slot.life = 2.6 + random() * 0.7
    slot.scale = 4.4 + random() * 1.6
    slot.spin = (random() - 0.5) * 1.1
    const palette = COLORS.filter((c) => c !== '#ffffff')
    slot.material.uniforms.uColorA.value.set(palette[Math.floor(random() * palette.length)])
    slot.material.uniforms.uColorB.value.set(random() < 0.65 ? '#ffffff' : palette[Math.floor(random() * palette.length)])
    return true
  }

  function update(t: number, pixelRatio: number) {
    while (nextAt <= t) {
      spawn(nextAt)
      nextAt += 0.75 + random() * 0.7
    }
    for (const burst of pool) {
      const p = (t - burst.time) / burst.life
      const alive = burst.time >= 0 && p >= 0 && p <= 1
      burst.points.visible = alive
      if (!alive) continue
      burst.material.uniforms.uProgress.value = p
      burst.material.uniforms.uScale.value = burst.scale
      burst.material.uniforms.uSpin.value = burst.spin
      burst.material.uniforms.uPixelRatio.value = pixelRatio
    }
  }

  return {
    group,
    update,
    dispose() {
      for (const burst of pool) {
        burst.points.geometry.dispose()
        burst.material.dispose()
      }
      shapes.clear()
    },
  }
}