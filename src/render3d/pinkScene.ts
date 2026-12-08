import * as THREE from 'three'
import { createFireworks } from './fireworks'

/**
 * 粉色圣诞树 —— 仿「一颗星把树画出来」的结构：
 * 一颗粉色爱心从冰面弹起，沿螺旋上升拖出一条光带，光带画到哪，树就长到哪；
 * 落到树顶成为心形树冠，随后雪花与祝福字依次点亮，成树后四周随机炸开粒子烟花。
 */

const TAU = Math.PI * 2
const TREE_H = 13
const TREE_R = 5.4
const TAPER = 0.84
const TURNS = 5.85

/** 时间轴：两次点水 → 沿螺旋画树 → 落冠 → 点亮 */
const PH = { touch1: 0.9, touch2: 1.9, drawEnd: 6.2, crown: 6.6, text: 7.15 }
const HEART_Y = TREE_H + 0.72
const LAKE_A = new THREE.Vector3(0.2, 0.9, 2.5)
const LAKE_B = new THREE.Vector3(-1.6, 0.9, -1.5)

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}

function seeded(seed: number) {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

/** 螺旋上的点，和着色器里的 garland() 保持同一条线 */
function helix(along: number, across: number, rotation: number) {
  const h = mix(0.015, 0.99, along)
  const angle = along * TAU * TURNS + 1.11 + rotation * 0.87
  const bend = 1 + 0.027 * Math.sin(along * 39) + 0.013 * Math.sin(angle * 3 - along * 12)
  const radius = (TREE_R * Math.pow(1 - h, TAPER) + mix(0.85, 0.06, along)) * bend
  const halfWidth = 0.05 + 0.16 * Math.pow(1 - along, 0.76)
  const lift = (Math.sin(angle + 0.77) * 0.16 + Math.cos(along * 21) * 0.12) * (1 - along)
  return new THREE.Vector3(
    Math.cos(angle) * (radius + across * halfWidth),
    TREE_H * h + lift + across * halfWidth * 0.5,
    Math.sin(angle) * (radius + across * halfWidth)
  )
}

function alongAt(t: number) {
  if (t <= PH.touch2) return 0
  if (t >= PH.drawEnd) return 1
  const f = clamp((t - PH.touch2) / (PH.drawEnd - PH.touch2))
  return f * (0.65 + 0.55 * f - 0.2 * f * f)
}

function heartTexture() {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const g = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.35, 'rgba(255,190,225,1)')
  g.addColorStop(1, 'rgba(255,80,160,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  ctx.globalCompositeOperation = 'source-atop'
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  const s = size / 2 / 17
  ctx.translate(size / 2, size / 2 + 10)
  for (let i = 0; i <= 60; i++) {
    const a = (i / 60) * TAU
    const x = 16 * Math.pow(Math.sin(a), 3)
    const y = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))
    if (i === 0) ctx.moveTo(x * s * 1.06, y * s * 1.06)
    else ctx.lineTo(x * s * 1.06, y * s * 1.06)
  }
  ctx.fill()
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function glowTexture(color: string) {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, color)
  g.addColorStop(0.25, color)
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  return new THREE.CanvasTexture(canvas)
}

function textTexture() {
  const width = 1600
  const height = 460
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, width, height)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = 'italic 700 150px "Brush Script MT", "Vivaldi", "Segoe Script", cursive'
  const grad = ctx.createLinearGradient(0, height * 0.25, 0, height * 0.75)
  grad.addColorStop(0, '#ffffff')
  grad.addColorStop(0.45, '#ffc4e6')
  grad.addColorStop(1, '#ff6bb2')
  ctx.fillStyle = grad
  ctx.shadowColor = 'rgba(255,104,178,0.9)'
  ctx.shadowBlur = 46
  ctx.fillText('Merry Christmas', width / 2, height / 2)
  ctx.shadowBlur = 18
  ctx.shadowColor = 'rgba(255,220,240,0.8)'
  ctx.fillText('Merry Christmas', width / 2, height / 2)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export interface PinkScene {
  group: THREE.Group
  mats: THREE.ShaderMaterial[]
  text: THREE.Sprite
  update(t: number): void
  settle(): void
  frameAt(t: number, aspect: number): { position: THREE.Vector3; target: THREE.Vector3 }
  dispose(): void
}

export function buildPinkScene(colors: string[]): PinkScene {
  const group = new THREE.Group()
  const mats: THREE.ShaderMaterial[] = []
  const textures: THREE.Texture[] = []
  const rand = seeded(20251225)
  const narrow = window.innerWidth < 680

  const pixelRatio = () => Math.min(window.devicePixelRatio || 1, 2)

  const palette = colors.map((c) => new THREE.Color(c))
  const pick = (t: number) => palette[Math.min(palette.length - 1, Math.floor(t * palette.length))]

  const material = (vertex: string, fragment: string, uniforms: Record<string, THREE.IUniform>) => {
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: pixelRatio() },
        uRotation: { value: 0 },
        ...uniforms,
        uColor: { value: new THREE.Color('#ff8fc8') },
      },
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    mats.push(mat)
    return mat
  }

  // ---------------------------------------------------------------- 树身粒子
  const count = narrow ? 9000 : 15000
  const branches: { h: number; radius: number; angle: number; bend: number }[] = []
  for (let tier = 0; tier < 15; tier++) {
    const height = 0.018 + tier * 0.064
    const branchCount = Math.round(26 - tier * 1.45)
    for (let i = 0; i < branchCount; i++) {
      const angle = (i + (rand() - 0.5) * 0.73) * (TAU / branchCount) + tier * 1.41
      const radius = TREE_R * Math.pow(1 - height, TAPER) * (0.86 + 0.17 * rand())
      branches.push({ h: height + (rand() - 0.5) * 0.03, radius, angle, bend: 0.1 + 0.09 * rand() })
    }
  }

  const positions = new Float32Array(count * 3)
  const origins = new Float32Array(count * 3)
  const styles = new Float32Array(count * 4)
  const treeColors = new Float32Array(count * 3)

  for (let i = 0; i < count; i++) {
    let x: number, y: number, z: number
    const onBranch = rand() < 0.72
    if (onBranch) {
      const branch = branches[Math.floor(rand() * branches.length)]
      const length = 0.24 + 0.76 * Math.pow(rand(), 0.73)
      const along = branch.radius * length
      const spread = branch.radius * (0.7 - length * 0.56)
      const side = (rand() + rand() - 1) * spread * 0.52
      const tuft = (rand() + rand() - 1) * spread * 0.092
      const angle = branch.angle + (1 - length) * 0.22 * Math.sin(branch.angle * 3)
      x = Math.cos(angle) * along - Math.sin(angle) * side
      z = Math.sin(angle) * along + Math.cos(angle) * side
      const raisedTip = 0.02 * Math.pow(length, 5)
      y = TREE_H * (branch.h + branch.bend * Math.pow(1 - length, 1.6) + raisedTip) + tuft
    } else {
      const level = rand()
      const height = 0.012 + 0.55 * Math.pow(level, 0.82)
      const angle = rand() * TAU
      const envelope = TREE_R * Math.pow(1 - height, TAPER)
      const pocket = rand() < 0.65 ? 0.64 + 0.3 * Math.pow(rand(), 0.84) : 0.2 + 0.57 * Math.sqrt(rand())
      const grain = 0.976 + 0.023 * Math.sin(angle * 9 + height * 49)
      const radius = envelope * pocket * grain
      x = Math.cos(angle) * radius
      z = Math.sin(angle) * radius
      y = height * TREE_H
    }

    positions[i * 3] = x
    positions[i * 3 + 1] = y
    positions[i * 3 + 2] = z

    // 开场时先在树根周围打转，再飞向自己的位置
    const approach = rand() * TAU
    const reach = 1.2 + 2.6 * Math.pow(rand(), 0.85)
    origins[i * 3] = Math.cos(approach) * reach
    origins[i * 3 + 1] = -0.4 + Math.sin(approach * 2) * 0.3 + 1.5 * Math.pow(rand(), 2.2)
    origins[i * 3 + 2] = Math.sin(approach) * reach

    // 亮度长尾：大多数偏暗，少数很亮；稀有「灯点」更大更亮
    const rare = rand() < 0.012
    const size = rare ? 3.6 + rand() * 2.6 : 0.95 + Math.pow(rand(), 1.8) * 1.6
    const bright = rare ? 0.9 + rand() * 0.35 : 0.26 + Math.pow(rand(), 1.7) * 0.8
    styles[i * 4] = size
    styles[i * 4 + 1] = bright
    styles[i * 4 + 2] = rand()
    styles[i * 4 + 3] = rare ? 1 : 0

    const color = pick(rand() < 0.72 ? rand() * 0.5 : rand() < 0.9 ? 0.5 + rand() * 0.3 : 0.85 + rand() * 0.15)
    treeColors[i * 3] = color.r
    treeColors[i * 3 + 1] = color.g
    treeColors[i * 3 + 2] = color.b
  }

  const treeGeo = new THREE.BufferGeometry()
  treeGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  treeGeo.setAttribute('aOrigin', new THREE.BufferAttribute(origins, 3))
  treeGeo.setAttribute('aStyle', new THREE.BufferAttribute(styles, 4))
  treeGeo.setAttribute('aColor', new THREE.BufferAttribute(treeColors, 3))

  const treeMat = material(
    /* glsl */ `
      attribute vec3 aOrigin;
      attribute vec4 aStyle;
      attribute vec3 aColor;
      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uRotation;
      uniform float uGrowth;
      varying vec3 vColor;
      varying float vAlpha;
      varying float vKind;

      void main() {
        float height = clamp(position.y / ${TREE_H.toFixed(2)}, 0.0, 1.0);
        float wake = uGrowth - height + (aStyle.z - 0.5) * 0.06;
        float alive = smoothstep(-0.03, 0.05, wake);
        float gather = smoothstep(-0.04, 0.10, wake);

        // 被画到之前：一团绕着树根旋转的散云
        float ang = uTime * 0.69 - gather;
        vec3 scattered = vec3(
          aOrigin.x * cos(ang) - aOrigin.z * sin(ang),
          aOrigin.y,
          aOrigin.z * cos(ang) + aOrigin.x * sin(ang)
        );
        vec3 approach = position;
        approach.xz = position.xz * (1.05 + 0.12 * aStyle.z) + scattered.xz * 0.09;
        approach.y -= 0.04 + 0.14 * aStyle.z;
        vec3 p = mix(approach, position, gather);
        p.y += sin(gather * 3.14159265) * (0.02 + 0.07 * aStyle.z);

        float cs = cos(uRotation), sn = sin(uRotation);
        p.xz = vec2(p.x * cs - p.z * sn, p.z * cs + p.x * sn);
        p.xz *= 1.0 + 0.006 * sin(uTime * 0.93 + p.y * 3.1);

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aStyle.x * uPixelRatio * ${narrow ? '24.0' : '28.0'} / max(2.0, -mv.z);

        // 深度近侧光照：背面暗、正面亮
        float nearSide = smoothstep(-2.9, 2.9, p.z);
        float pulse = 0.86 + 0.14 * sin(uTime * 2.6 + aStyle.z * 19.0);
        float kindBoost = aStyle.w > 0.5 ? 1.7 : 1.0;
        vAlpha = alive * aStyle.y * (0.34 + 0.66 * nearSide) * pulse * kindBoost * 1.25;
        vColor = aColor * (0.86 + 0.14 * nearSide);
        vKind = aStyle.w;
      }
    `,
    /* glsl */ `
      varying vec3 vColor;
      varying float vAlpha;
      varying float vKind;

      void main() {
        vec2 offset = abs(gl_PointCoord * 2.0 - 1.0);
        float d2 = dot(offset, offset);
        float core = exp(-2.6 * d2) * (1.0 - smoothstep(0.4, 1.0, d2));
        if (vKind > 0.5) {
          float arms = exp(-min(offset.x, offset.y) * 17.0) * exp(-max(offset.x, offset.y) * 2.4);
          core += arms * 0.55 * (1.0 - smoothstep(0.6, 1.0, max(offset.x, offset.y)));
        }
        if (vAlpha <= 0.001) discard;
        gl_FragColor = vec4(vColor * core, vAlpha);
      }
    `,
    { uGrowth: { value: 0 } }
  )

  const tree = new THREE.Points(treeGeo, treeMat)
  tree.frustumCulled = false
  group.add(tree)

  // ---------------------------------------------------------------- 光带（三角带）
  const RIBBON_SAMPLES = narrow ? 700 : 1200
  const ribbonGeo = new THREE.BufferGeometry()
  const ribbonPos = new Float32Array((RIBBON_SAMPLES + 1) * 2 * 3)
  const ribbonAlong = new Float32Array((RIBBON_SAMPLES + 1) * 2)
  const ribbonAcross = new Float32Array((RIBBON_SAMPLES + 1) * 2)
  for (let i = 0; i <= RIBBON_SAMPLES; i++) {
    const along = i / RIBBON_SAMPLES
    for (let side = 0; side < 2; side++) {
      const idx = i * 2 + side
      ribbonAlong[idx] = along
      ribbonAcross[idx] = side === 0 ? -1 : 1
    }
  }
  ribbonGeo.setAttribute('position', new THREE.BufferAttribute(ribbonPos, 3))
  ribbonGeo.setAttribute('aAlong', new THREE.BufferAttribute(ribbonAlong, 1))
  ribbonGeo.setAttribute('aAcross', new THREE.BufferAttribute(ribbonAcross, 1))
  const ribbonIndex: number[] = []
  for (let i = 0; i < RIBBON_SAMPLES; i++) {
    const a = i * 2
    ribbonIndex.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
  }
  ribbonGeo.setIndex(ribbonIndex)

  const helixGLSL = /* glsl */ `
    const float TAU = 6.28318530718;
    const float TURNS = ${TURNS.toFixed(2)};

    vec3 garland(float along, float across, float phase) {
      float h = mix(0.015, 0.99, along);
      float angle = along * TAU * TURNS + 1.11 + phase;
      float bend = 1.0 + 0.027 * sin(along * 39.0) + 0.013 * sin(angle * 3.0 - along * 12.0);
      float radius = (${TREE_R.toFixed(2)} * pow(1.0 - h, ${TAPER.toFixed(2)}) + mix(0.85, 0.06, along)) * bend;
      float halfWidth = 0.05 + 0.16 * pow(1.0 - along, 0.76);
      float lift = (sin(angle + 0.77) * 0.16 + cos(along * 21.0) * 0.12) * (1.0 - along);
      return vec3(cos(angle) * (radius + across * halfWidth), ${TREE_H.toFixed(2)} * h + lift + across * halfWidth * 0.5, sin(angle) * (radius + across * halfWidth));
    }
  `

  const ribbonMat = material(
    /* glsl */ `
      attribute float aAlong;
      attribute float aAcross;
      uniform float uTime;
      uniform float uRotation;
      uniform float uLit;
      uniform float uOpacity;
      varying float vAlong;
      varying float vAcross;
      varying float vLit;
      ${helixGLSL}

      void main() {
        vec3 p = garland(aAlong, aAcross, uRotation * 0.87);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        vAlong = aAlong;
        vAcross = aAcross;
        vLit = uLit;
      }
    `,
    /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      varying float vAlong;
      varying float vAcross;
      varying float vLit;

      void main() {
        float lit = smoothstep(vLit + 0.012, vLit - 0.03, vAlong);
        float head = exp(-pow((vLit - vAlong) * 26.0, 2.0));
        float edge = pow(1.0 - abs(vAcross), 0.55);
        float flow = 0.6 + 0.4 * sin(vAlong * 90.0 - uTime * 6.2);
        vec3 color = mix(vec3(1.0, 0.42, 0.72), vec3(1.0, 0.86, 0.95), 0.35 + 0.65 * edge);
        float alpha = uOpacity * lit * edge * (0.5 + 0.5 * flow) + head * 0.85;
        if (alpha <= 0.002) discard;
        gl_FragColor = vec4(color * (0.8 + 0.8 * head), alpha * 0.9);
      }
    `,
    {
      uLit: { value: 0 },
      uOpacity: { value: 1 },
    }
  )
  const ribbon = new THREE.Mesh(ribbonGeo, ribbonMat)
  ribbon.frustumCulled = false
  ribbon.renderOrder = 2
  group.add(ribbon)

  // ---------------------------------------------------------------- 串珠线（扇贝形）

  // ---------------------------------------------------------------- 流速光点（彗星头 + 尾巴）
  const streams = 6
  const tail = narrow ? 40 : 64
  const dustCount = streams * tail
  const dustGeo = new THREE.BufferGeometry()
  const dustBase = new Float32Array(dustCount)
  const dustDelay = new Float32Array(dustCount)
  const dustStyle = new Float32Array(dustCount)
  for (let s = 0; s < streams; s++) {
    for (let i = 0; i < tail; i++) {
      const idx = s * tail + i
      dustBase[idx] = (s + 0.13 * Math.sin(s * 9.1)) / streams
      dustDelay[idx] = i === 0 ? 0 : 0.004 + 0.09 * Math.pow(rand(), 1.42)
      dustStyle[idx] = i === 0 ? 1 : 0
    }
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(dustCount * 3), 3))
  dustGeo.setAttribute('aBase', new THREE.BufferAttribute(dustBase, 1))
  dustGeo.setAttribute('aDelay', new THREE.BufferAttribute(dustDelay, 1))
  dustGeo.setAttribute('aStyle', new THREE.BufferAttribute(dustStyle, 1))

  const dustMat = material(
    /* glsl */ `
      attribute float aBase;
      attribute float aDelay;
      attribute float aStyle;
      uniform float uTime;
      uniform float uRotation;
      uniform float uPixelRatio;
      uniform float uOpacity;
      varying float vAlpha;
      varying float vHead;
      ${helixGLSL}

      void main() {
        float along = mod(aBase + uTime * 0.055 - aDelay, 1.0);
        vec3 p = garland(along, 0.0, uRotation * 0.87);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (aStyle > 0.5 ? 4.2 : 1.2) * uPixelRatio * 26.0 / max(2.0, -mv.z);
        vAlpha = uOpacity * (aStyle > 0.5 ? 0.95 : 0.5 * (1.0 - aDelay * 6.0));
        vHead = aStyle;
      }
    `,
    /* glsl */ `
      varying float vAlpha;
      varying float vHead;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float d = length(c);
        float a = smoothstep(0.5, 0.05, d);
        vec3 color = mix(vec3(1.0, 0.6, 0.82), vec3(1.0, 0.95, 0.98), vHead);
        if (vAlpha <= 0.002) discard;
        gl_FragColor = vec4(color, a * vAlpha);
      }
    `,
    { uOpacity: { value: 0 } }
  )
  const dust = new THREE.Points(dustGeo, dustMat)
  dust.frustumCulled = false
  group.add(dust)

  // ---------------------------------------------------------------- 烟花（成树后随机绽放）
  const fireworks = createFireworks(narrow)
  group.add(fireworks.group)


  // ---------------------------------------------------------------- 树顶心形
  const heartCount = narrow ? 820 : 1200
  const heartGeo = new THREE.BufferGeometry()
  const heartPos = new Float32Array(heartCount * 3)
  const heartSeed = new Float32Array(heartCount)
  for (let i = 0; i < heartCount; i++) {
    const t = rand() * TAU
    const outline = rand() < 0.7
    const fill = outline ? 1 : Math.pow(rand(), 0.55)
    const x = 16 * Math.pow(Math.sin(t), 3) * fill
    const y = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * fill
    const scale = 0.072
    heartPos[i * 3] = x * scale + (rand() - 0.5) * 0.1
    heartPos[i * 3 + 1] = y * scale + (rand() - 0.5) * 0.1
    heartPos[i * 3 + 2] = (rand() - 0.5) * 0.36
    heartSeed[i] = rand()
  }
  heartGeo.setAttribute('position', new THREE.BufferAttribute(heartPos, 3))
  heartGeo.setAttribute('aSeed', new THREE.BufferAttribute(heartSeed, 1))

  const heartMat = material(
    /* glsl */ `
      attribute float aSeed;
      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uOpacity;
      varying float vAlpha;
      varying float vColorSeed;

      void main() {
        vec3 p = position * 1.0;
        float sway = 0.07 * sin(uTime * 0.65);
        float cs = cos(sway), sn = sin(sway);
        p.xz = vec2(p.x * cs - p.z * sn, p.z * cs + p.x * sn);
        p.y += sin(uTime * 1.1 + p.x * 0.7) * 0.05;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (1.5 + aSeed * 1.8) * uPixelRatio * 26.0 / max(2.0, -mv.z);
        float twinkle = 0.6 + 0.4 * sin(uTime * 3.6 + aSeed * 26.0);
        vAlpha = uOpacity * twinkle;
        vColorSeed = aSeed;
      }
    `,
    /* glsl */ `
      uniform float uTime;
      varying float vAlpha;
      varying float vColorSeed;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float d = length(c);
        float a = smoothstep(0.5, 0.06, d);
        vec3 color = mix(vec3(1.0, 0.42, 0.72), vec3(1.0, 0.93, 0.97), 0.35 + 0.65 * vColorSeed);
        if (vAlpha <= 0.002) discard;
        gl_FragColor = vec4(color, a * vAlpha);
      }
    `,
    { uOpacity: { value: 0 } }
  )
  const crown = new THREE.Points(heartGeo, heartMat)
  crown.frustumCulled = false
  crown.position.set(0, HEART_Y, 0)
  group.add(crown)

  const crownGlowTex = glowTexture('rgba(255,140,200,0.85)')
  textures.push(crownGlowTex)
  const crownGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: crownGlowTex,
      color: new THREE.Color('#ff7ec4'),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0,
    })
  )
  crownGlow.scale.set(5.4, 5.4, 1)
  crownGlow.position.set(0, HEART_Y, -0.4)
  group.add(crownGlow)

  // ---------------------------------------------------------------- 飞行中的爱心（画笔）
  const heartTex = heartTexture()
  const headGlowTex = glowTexture('rgba(255,150,205,0.9)')
  textures.push(heartTex, headGlowTex)

  const head = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: heartTex,
      color: new THREE.Color('#ff6fb8'),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  )
  head.scale.set(1.95, 1.95, 1)
  group.add(head)

  const headGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: headGlowTex,
      color: new THREE.Color('#ff7ec4'),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0.55,
    })
  )
  headGlow.scale.set(6.4, 6.4, 1)
  group.add(headGlow)

  // ---------------------------------------------------------------- 冰面
  const lakeGeo = new THREE.PlaneGeometry(64, 64)
  const lakeMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uTouch1: { value: PH.touch1 },
      uTouch2: { value: PH.touch2 },
      uHeart: { value: new THREE.Vector3(0, 0, 0) },
      uOpacity: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uTouch1;
      uniform float uTouch2;
      uniform vec3 uHeart;
      uniform float uOpacity;
      varying vec2 vUv;

      float ring(float d, float age) {
        if (age < 0.0) return 0.0;
        float w = age * 0.55;
        float band = exp(-pow((d - w) * 11.0, 2.0));
        return band * (1.0 - smoothstep(0.0, 1.15, age));
      }

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float d = length(p);
        float base = exp(-d * d * 3.2) * 0.42;
        float age1 = uTime - uTouch1;
        float age2 = uTime - uTouch2;
        float rings = ring(d, age1) * 0.55 + ring(d, age2) * 0.7;
        // 爱心在水面的倒影：一道竖向的柔光
        vec2 heartUv = vec2(vUv.x - 0.5, vUv.y - 0.46);
        float heart = exp(-pow(heartUv.x * 16.0, 2.0)) * exp(-pow((vUv.y - 0.46) * 7.0, 2.0));
        heart *= smoothstep(-0.2, 0.2, uHeart.y) * exp(-uHeart.y * 0.12) * 0.5;
        float fade = 1.0 - smoothstep(0.30, 0.92, d);
        float sparkle = 0.92 + 0.08 * sin(vUv.x * 34.0 + vUv.y * 23.0 + uTime * 0.9);
        float alpha = uOpacity * (base * 0.8 + rings + heart) * fade * sparkle;
        if (alpha <= 0.002) discard;
        vec3 color = mix(vec3(0.62, 0.30, 0.50), vec3(1.0, 0.86, 0.94), rings + heart * 3.0);
        gl_FragColor = vec4(color, alpha * 0.5);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  const lake = new THREE.Mesh(lakeGeo, lakeMat)
  lake.rotation.x = -Math.PI / 2
  lake.position.y = 0.02
  group.add(lake)

  // ---------------------------------------------------------------- 雪
  const snowCount = narrow ? 420 : 700
  const snowGeo = new THREE.BufferGeometry()
  const snowPos = new Float32Array(snowCount * 3)
  const snowSeed = new Float32Array(snowCount)
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (rand() - 0.5) * 46
    snowPos[i * 3 + 1] = rand() * 34 - 6
    snowPos[i * 3 + 2] = (rand() - 0.5) * 44 - 4
    snowSeed[i] = rand()
  }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3))
  snowGeo.setAttribute('aSeed', new THREE.BufferAttribute(snowSeed, 1))

  const snowMat = material(
    /* glsl */ `
      attribute float aSeed;
      uniform float uTime;
      uniform float uPixelRatio;
      void main() {
        vec3 p = position;
        p.y = mod(p.y - uTime * (0.45 + aSeed * 0.55) + 8.0, 34.0) - 8.0;
        p.x += sin(uTime * 0.32 + aSeed * 9.0) * 0.8;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (1.6 + aSeed * 2.6) * uPixelRatio * 26.0 / max(1.0, -mv.z);
      }
    `,
    /* glsl */ `
      varying float vSeed;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float d = length(c);
        float a = smoothstep(0.5, 0.05, d);
        gl_FragColor = vec4(1.0, 0.86, 0.94, a * 0.26);
      }
    `,
    {}
  )
  const snow = new THREE.Points(snowGeo, snowMat)
  snow.frustumCulled = false
  group.add(snow)

  // ---------------------------------------------------------------- 祝福字
  const textTex = textTexture()
  textures.push(textTex)
  const text = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textTex,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      opacity: 0,
      blending: THREE.AdditiveBlending,
    })
  )
  text.scale.set(11.9, 3.42, 1)
  text.position.set(0, -1.2, 2.4)
  text.renderOrder = 5
  group.add(text)

  // ---------------------------------------------------------------- 时间轴
  const state = { t: 0 }

  function headAt(t: number) {
    const rotation = t * 0.06
    if (t < PH.touch1) {
      const f = clamp(t / PH.touch1)
      const ease = 1 - Math.pow(1 - f, 2.4)
      return {
        pos: new THREE.Vector3(mix(1.4, LAKE_A.x, ease), mix(-2.6, LAKE_A.y, ease), mix(4.2, LAKE_A.z, ease)),
        glow: 0.7,
      }
    }
    if (t < PH.touch2) {
      const f = clamp((t - PH.touch1) / (PH.touch2 - PH.touch1))
      const bounce = 4 * f * (1 - f)
      const pos = LAKE_A.clone().lerp(LAKE_B, f)
      pos.y = LAKE_A.y + bounce * 1.5
      return { pos, glow: 0.8 + bounce * 0.3 }
    }
    if (t < PH.drawEnd) {
      const along = alongAt(t)
      return { pos: helix(along, 0, rotation), glow: 1.0 }
    }
    const f = smooth(PH.drawEnd, PH.crown, t)
    const pos = helix(1, 0, rotation).lerp(new THREE.Vector3(0, HEART_Y, 0), f)
    return { pos, glow: mix(1.0, 0.0, smooth(PH.crown - 0.1, PH.crown + 0.35, t)) }
  }

  function update(t: number) {
    state.t = t
    const rotation = t * 0.06
    const along = alongAt(t)
    const growth = along + 0.012

    for (const m of mats) {
      m.uniforms.uTime.value = t
      m.uniforms.uRotation.value = rotation
    }
    treeMat.uniforms.uGrowth.value = growth
    ribbonMat.uniforms.uLit.value = along
    ribbonMat.uniforms.uOpacity.value = 1 - smooth(PH.drawEnd + 0.2, PH.crown + 0.5, t) * 0.92
    dustMat.uniforms.uOpacity.value = smooth(PH.drawEnd - 0.2, PH.drawEnd + 0.8, t)

    crownGlow.material.opacity = smooth(PH.crown - 0.05, PH.crown + 0.9, t) * 0.24
    crownGlow.scale.setScalar(mix(3.2, 4.6, smooth(PH.crown, PH.crown + 1.2, t)))
    heartMat.uniforms.uOpacity.value = smooth(PH.crown + 0.05, PH.crown + 1.1, t) * 0.82

    const h = headAt(t)
    head.position.copy(h.pos)
    headGlow.position.copy(h.pos)
    head.material.opacity = clamp(h.glow * 1.1)
    headGlow.material.opacity = clamp(h.glow * 0.3)
    const pulse = 1 + 0.05 * Math.sin(t * 6.2)
    head.scale.setScalar(1.95 * pulse)
    headGlow.scale.setScalar(6.4 * mix(1, 1.18, smooth(PH.touch1, PH.drawEnd, t)))

    fireworks.update(t, pixelRatio())
    lakeMat.uniforms.uTime.value = t
    lakeMat.uniforms.uHeart.value.copy(h.pos)

    const textIn = smooth(PH.text, PH.text + 1.3, t)
    const flicker = 0.66 + 0.34 * Math.pow(0.5 + 0.5 * Math.sin(t * 4.4), 1.4) + 0.08 * Math.sin(t * 11.3)
    text.material.opacity = textIn * Math.min(1, flicker)
    text.position.y = -1.2 + 0.35 * (1 - smooth(PH.text, PH.text + 1.5, t))
  }

  return {
    group,
    mats,
    text,
    update,
    settle() {
      update(10)
    },
    frameAt(t: number, aspect: number) {
      const finalZ = aspect < 0.8 ? 30 : aspect < 1.25 ? 27 : 23.5
      const k = smooth(PH.touch2, PH.drawEnd, t)
      return {
        position: new THREE.Vector3(0, mix(5.2, 8.2, k), mix(24.5, finalZ, k)),
        target: new THREE.Vector3(0, mix(3.4, 7.6, k), 0),
      }
    },
    dispose() {
      treeGeo.dispose()
      treeMat.dispose()
      ribbonGeo.dispose()
      ribbonMat.dispose()
      dustGeo.dispose()
      dustMat.dispose()
      fireworks.dispose()
      heartGeo.dispose()
      heartMat.dispose()
      lakeGeo.dispose()
      lakeMat.dispose()
      snowGeo.dispose()
      snowMat.dispose()
      textures.forEach((t) => t.dispose())
    },
  }
}