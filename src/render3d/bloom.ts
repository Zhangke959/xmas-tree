import * as THREE from 'three'

const quadVert = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

const extractFrag = /* glsl */ `
  uniform sampler2D uSource;
  uniform float uThreshold;
  varying vec2 vUv;

  void main() {
    vec3 c = texture2D(uSource, vUv).rgb;
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    gl_FragColor = vec4(c * smoothstep(uThreshold, uThreshold + 0.18, l), 1.0);
  }
`

const blurFrag = /* glsl */ `
  uniform sampler2D uSource;
  uniform vec2 uStep;
  varying vec2 vUv;

  void main() {
    vec3 sum = texture2D(uSource, vUv).rgb * 0.2270270270;
    sum += texture2D(uSource, vUv + uStep * 1.3846153846).rgb * 0.3162162162;
    sum += texture2D(uSource, vUv - uStep * 1.3846153846).rgb * 0.3162162162;
    sum += texture2D(uSource, vUv + uStep * 3.2307692308).rgb * 0.0702702703;
    sum += texture2D(uSource, vUv - uStep * 3.2307692308).rgb * 0.0702702703;
    gl_FragColor = vec4(sum, 1.0);
  }
`

const compositeFrag = /* glsl */ `
  uniform sampler2D uSource;
  uniform sampler2D uBloom;
  uniform float uStrength;
  uniform vec3 uTint;
  varying vec2 vUv;

  void main() {
    vec3 sharp = texture2D(uSource, vUv).rgb;
    vec3 halo = texture2D(uBloom, vUv).rgb * uTint * uStrength;
    // 一束很淡的中央环境光，把树从纯黑里托起来
    vec2 center = (vUv - vec2(0.5, 0.45)) * vec2(2.4, 1.7);
    vec3 ambience = vec3(0.030, 0.016, 0.030) * exp(-dot(center, center) * 1.6);
    vec3 color = min(ambience + sharp + halo, vec3(1.0));
    // 只让亮的地方不透明，暗部透出页面自己的背景色（画布保持透明叠加）
    float alpha = clamp(max(max(color.r, color.g), color.b) * 1.6, 0.0, 1.0);
    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }
`

/**
 * 屏幕空间 Bloom：提亮 → 横竖两次高斯 → 合成。
 * 光晕在屏幕空间完成，粒子叠得再密也不会糊成白块。
 */
export class Bloom {
  private renderer: THREE.WebGLRenderer
  private quad: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>
  private camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private quadScene = new THREE.Scene()
  private sceneTarget: THREE.WebGLRenderTarget
  private glowA: THREE.WebGLRenderTarget
  private glowB: THREE.WebGLRenderTarget
  private extract: THREE.ShaderMaterial
  private blur: THREE.ShaderMaterial
  private composite: THREE.ShaderMaterial
  private width = 1
  private height = 1

  constructor(renderer: THREE.WebGLRenderer, width: number, height: number) {
    this.renderer = renderer
    const options = {
      type: THREE.HalfFloatType,
      depthBuffer: false,
      stencilBuffer: false,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
    }
    this.sceneTarget = new THREE.WebGLRenderTarget(1, 1, { ...options, depthBuffer: true })
    this.glowA = new THREE.WebGLRenderTarget(1, 1, options)
    this.glowB = new THREE.WebGLRenderTarget(1, 1, options)

    this.extract = new THREE.ShaderMaterial({
      uniforms: { uSource: { value: null }, uThreshold: { value: 0.46 } },
      vertexShader: quadVert,
      fragmentShader: extractFrag,
      depthTest: false,
      depthWrite: false,
    })
    this.blur = new THREE.ShaderMaterial({
      uniforms: { uSource: { value: null }, uStep: { value: new THREE.Vector2() } },
      vertexShader: quadVert,
      fragmentShader: blurFrag,
      depthTest: false,
      depthWrite: false,
    })
    this.composite = new THREE.ShaderMaterial({
      uniforms: {
        uSource: { value: null },
        uBloom: { value: null },
        uStrength: { value: 1.15 },
        uTint: { value: new THREE.Color(1.0, 0.52, 0.78) },
      },
      vertexShader: quadVert,
      fragmentShader: compositeFrag,
      depthTest: false,
      depthWrite: false,
    })

    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.extract)
    this.quad.frustumCulled = false
    this.quadScene.add(this.quad)
    this.setSize(width, height)
  }

  setSize(width: number, height: number) {
    this.width = Math.max(2, Math.floor(width))
    this.height = Math.max(2, Math.floor(height))
    this.sceneTarget.setSize(this.width, this.height)
    const gw = Math.max(2, Math.floor(this.width / 2))
    const gh = Math.max(2, Math.floor(this.height / 2))
    this.glowA.setSize(gw, gh)
    this.glowB.setSize(gw, gh)
  }

  private draw(mat: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null) {
    this.quad.material = mat
    this.renderer.setRenderTarget(target)
    this.renderer.clear(true, false, false)
    this.renderer.render(this.quadScene, this.camera)
  }

  render(scene: THREE.Scene, camera: THREE.Camera) {
    const renderer = this.renderer
    renderer.setRenderTarget(this.sceneTarget)
    renderer.clear()
    renderer.render(scene, camera)

    const texel = new THREE.Vector2(1 / this.width, 1 / this.height)
    this.extract.uniforms.uSource.value = this.sceneTarget.texture
    this.draw(this.extract, this.glowA)

    const gw = this.glowA.width
    const gh = this.glowA.height

    this.blur.uniforms.uSource.value = this.glowA.texture
    this.blur.uniforms.uStep.value.set((texel.x * this.width) / gw, 0)
    this.draw(this.blur, this.glowB)

    this.blur.uniforms.uSource.value = this.glowB.texture
    this.blur.uniforms.uStep.value.set(0, (texel.y * this.height) / gh)
    this.draw(this.blur, this.glowA)

    this.composite.uniforms.uSource.value = this.sceneTarget.texture
    this.composite.uniforms.uBloom.value = this.glowA.texture
    this.draw(this.composite, null)
  }

  dispose() {
    this.sceneTarget.dispose()
    this.glowA.dispose()
    this.glowB.dispose()
    this.extract.dispose()
    this.blur.dispose()
    this.composite.dispose()
    this.quad.geometry.dispose()
  }
}