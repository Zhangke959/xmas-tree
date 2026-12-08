import * as THREE from 'three'
import type { TreeTheme } from '../state/schema'
import { Bloom } from './bloom'
import { buildPinkScene, type PinkScene } from './pinkScene'

export interface TreeSceneOptions {
  canvas: HTMLCanvasElement
  theme: TreeTheme
}

const THEME_COLORS: Record<TreeTheme, string[]> = {
  pink: ['#ff8fc8', '#ff4fa3', '#ffa8d8', '#ffd6ea', '#ff6fb8', '#d477ff'],
  blue: ['#9fdcff', '#4ea8ff', '#7fc4ff', '#d6f2ff', '#6f9dff', '#a9c8ff'],
  green: ['#9bffc4', '#4ade80', '#7dffb0', '#d9ffe4', '#48d597', '#b6ffd6'],
  mixed: ['#ff8fc8', '#8fd8ff', '#7dffb0', '#ffd061', '#ff6fb8', '#a48bff'],
}

/**
 * 3D 圣诞树。整棵树的动画（爱心起飞 → 沿螺旋画树 → 落冠 → 点亮）都由
 * pinkScene 的着色器实时计算；这里负责渲染器、Bloom 后处理、相机取景与快照。
 */
export class TreeScene {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera: THREE.PerspectiveCamera
  private clock = new THREE.Clock()
  private raf = 0
  private disposed = false
  private pink: PinkScene
  private bloom: Bloom
  private canvas: HTMLCanvasElement
  private aspect = 1
  private frozen: number | null = null
  private onResize = () => this.resize()

  constructor(opts: TreeSceneOptions) {
    this.canvas = opts.canvas

    const gl = opts.canvas.getContext('webgl2') || opts.canvas.getContext('webgl')
    if (!gl) throw new Error('WebGL 不可用')

    this.renderer = new THREE.WebGLRenderer({
      canvas: opts.canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    })
    this.renderer.setClearColor(0x000000, 0)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    this.renderer.outputColorSpace = THREE.SRGBColorSpace

    this.camera = new THREE.PerspectiveCamera(52, 1, 0.1, 200)
    this.camera.position.set(0, 9, 30)
    this.camera.lookAt(0, 7.2, 0)

    this.scene.fog = new THREE.FogExp2(0x160a18, 0.0062)

    this.pink = buildPinkScene(THEME_COLORS[opts.theme])
    this.scene.add(this.pink.group)

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const parent = this.canvas.parentElement
    const w = parent?.clientWidth || this.canvas.clientWidth || window.innerWidth
    const h = parent?.clientHeight || this.canvas.clientHeight || window.innerHeight
    this.bloom = new Bloom(this.renderer, Math.max(2, w * dpr), Math.max(2, h * dpr))

    this.resize()
    window.addEventListener('resize', this.onResize)
    this.canvas.style.touchAction = 'manipulation'

    ;(window as unknown as Record<string, unknown>).__treeScene = this
    this.loop()
  }

  private loop = () => {
    if (this.disposed) return
    this.raf = requestAnimationFrame(this.loop)
    const t = this.frozen ?? this.clock.getElapsedTime()
    this.pink.update(t)
    const frame = this.pink.frameAt(t, this.aspect)
    this.camera.position.copy(frame.position)
    this.camera.lookAt(frame.target)
    this.bloom.render(this.scene, this.camera)
  }

  /** 给截图自动化用：把时间冻结在某一秒（传 null 恢复实时） */
  setTime(t: number | null) {
    this.frozen = t
  }

  /**
   * 拍一张透明底的树（给分享海报合成用）。
   * 跳过 Bloom（海报要自己控背景），临时放大到 2 倍并重新取景，取完立刻恢复。
   */
  snapshot(width = 900, height = 1150): string {
    if (this.disposed) return ''
    const prev = new THREE.Vector2()
    this.renderer.getSize(prev)
    const prevRatio = this.renderer.getPixelRatio()
    const prevAspect = this.camera.aspect
    const prevPos = this.camera.position.clone()
    const prevTarget = new THREE.Vector3(0, 7.2, 0)
    try {
      this.renderer.setPixelRatio(2)
      this.renderer.setSize(width, height, false)
      const aspect = width / height
      this.camera.aspect = aspect
      this.camera.updateProjectionMatrix()
      this.pink.settle()
      const frame = this.pink.frameAt(10, aspect)
      this.camera.position.copy(frame.position)
      this.camera.lookAt(frame.target)
      prevTarget.copy(frame.target)
      this.pink.text.visible = false
      this.renderer.setRenderTarget(null)
      this.renderer.clear()
      this.renderer.render(this.scene, this.camera)
      return this.canvas.toDataURL('image/png')
    } catch {
      return ''
    } finally {
      this.pink.text.visible = true
      this.renderer.setPixelRatio(prevRatio)
      this.renderer.setSize(prev.x, prev.y, false)
      this.camera.aspect = prevAspect
      this.camera.position.copy(prevPos)
      this.camera.lookAt(prevTarget)
      this.camera.updateProjectionMatrix()
    }
  }

  private resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    this.renderer.setPixelRatio(dpr)
    for (const m of this.pink.mats) m.uniforms.uPixelRatio.value = dpr
    const parent = this.canvas.parentElement
    const w = parent?.clientWidth || this.canvas.clientWidth || window.innerWidth
    const h = parent?.clientHeight || this.canvas.clientHeight || window.innerHeight
    this.aspect = w / Math.max(1, h)
    this.renderer.setSize(w, h, false)
    this.bloom.setSize(Math.max(2, w * dpr), Math.max(2, h * dpr))
    this.camera.aspect = this.aspect
    this.camera.updateProjectionMatrix()
  }

  dispose() {
    this.disposed = true
    cancelAnimationFrame(this.raf)
    window.removeEventListener('resize', this.onResize)
    this.bloom.dispose()
    this.pink.dispose()
    this.renderer.dispose()
  }
}