import type { ParticleBurstSpec, ParticleKind, RenderViewTransform } from '../schema/types.js'
import { createParticleProgram, type GlContext, type ParticleProgramBundle } from './shaders.js'

const MAX_PARTICLES = 256
const FLOATS_PER_VERT = 9
const VERTS_PER_PARTICLE = 4
const INDICES_PER_PARTICLE = 6

interface ParticleSlot {
  active: boolean
  kind: ParticleKind
  shapeId: number
  age: number
  delay: number
  duration: number
  x: number
  y: number
  vx: number
  vy: number
  gravity: number
  drag: number
  sizeX: number
  sizeY: number
  rot: number
  rotSpeed: number
  flipPhase: number
  flipSpeed: number
  swayAmp: number
  swayFreq: number
  r: number
  g: number
  b: number
  baseAlpha: number
}

const PAGES_PALETTE: readonly [number, number, number][] = [
  [1.0, 0.99, 0.95],
  [0.99, 0.95, 0.8],
  [0.97, 0.84, 0.44],
  [1.0, 0.95, 0.96],
]

const SPARKLES_PALETTE: readonly [number, number, number][] = [
  [0.98, 0.45, 0.52],
  [0.99, 0.78, 0.24],
  [1.0, 0.96, 0.74],
  [0.52, 0.84, 1.0],
]

const RAIN_PALETTE: readonly [number, number, number][] = [
  [0.38, 0.65, 0.98],
  [0.58, 0.78, 0.99],
  [0.73, 0.9, 1.0],
]

const ZZZ_PALETTE: readonly [number, number, number][] = [
  [0.65, 0.71, 0.99],
  [0.78, 0.83, 1.0],
  [0.88, 0.91, 1.0],
]

function parseHexColor(hex?: string): [number, number, number] | null {
  if (!hex) return null
  const clean = hex.trim().replace(/^#/, '')
  if (clean.length === 3) {
    const c0 = clean[0] ?? '0'
    const c1 = clean[1] ?? '0'
    const c2 = clean[2] ?? '0'
    const r = Number.parseInt(c0 + c0, 16)
    const g = Number.parseInt(c1 + c1, 16)
    const b = Number.parseInt(c2 + c2, 16)
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return [r / 255, g / 255, b / 255]
    }
    return null
  }
  if (clean.length === 6) {
    const r = Number.parseInt(clean.slice(0, 2), 16)
    const g = Number.parseInt(clean.slice(2, 4), 16)
    const b = Number.parseInt(clean.slice(4, 6), 16)
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return [r / 255, g / 255, b / 255]
    }
  }
  return null
}

function createEmptySlot(): ParticleSlot {
  return {
    active: false,
    kind: 'sparkles',
    shapeId: 1,
    age: 0,
    delay: 0,
    duration: 1,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    gravity: 0,
    drag: 0,
    sizeX: 16,
    sizeY: 16,
    rot: 0,
    rotSpeed: 0,
    flipPhase: 0,
    flipSpeed: 0,
    swayAmp: 0,
    swayFreq: 0,
    r: 1,
    g: 1,
    b: 1,
    baseAlpha: 1,
  }
}

export class ParticleSystem {
  private readonly slots: ParticleSlot[]
  private readonly vertices = new Float32Array(MAX_PARTICLES * VERTS_PER_PARTICLE * FLOATS_PER_VERT)
  private readonly indices = new Uint16Array(MAX_PARTICLES * INDICES_PER_PARTICLE)
  private activeCount = 0
  private seed = 1337
  private canvasW = 864
  private canvasH = 1152

  private gl: GlContext | null = null
  private programBundle: ParticleProgramBundle | null = null
  private vbo: WebGLBuffer | null = null
  private ibo: WebGLBuffer | null = null

  constructor() {
    this.slots = new Array<ParticleSlot>(MAX_PARTICLES)
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.slots[i] = createEmptySlot()
      const vi = i * VERTS_PER_PARTICLE
      const ii = i * INDICES_PER_PARTICLE
      this.indices[ii] = vi
      this.indices[ii + 1] = vi + 1
      this.indices[ii + 2] = vi + 2
      this.indices[ii + 3] = vi + 2
      this.indices[ii + 4] = vi + 1
      this.indices[ii + 5] = vi + 3
    }
  }

  private rand(): number {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0
    return this.seed / 4294967296
  }

  public setCanvasSize(width: number, height: number): void {
    this.canvasW = Math.max(1, width)
    this.canvasH = Math.max(1, height)
  }

  public attachGl(gl: GlContext, gl2: boolean): void {
    this.releaseGl(false)
    this.gl = gl
    this.programBundle = createParticleProgram(gl, gl2)
    this.vbo = gl.createBuffer()
    this.ibo = gl.createBuffer()
    if (!this.vbo || !this.ibo) {
      this.releaseGl(false)
      throw new Error('Failed to create particle WebGL buffers')
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo)
    gl.bufferData(gl.ARRAY_BUFFER, this.vertices.byteLength, gl.DYNAMIC_DRAW)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, this.indices, gl.STATIC_DRAW)
    gl.bindBuffer(gl.ARRAY_BUFFER, null)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null)
  }

  public releaseGl(contextLost = false): void {
    if (this.gl && !contextLost) {
      if (this.vbo) this.gl.deleteBuffer(this.vbo)
      if (this.ibo) this.gl.deleteBuffer(this.ibo)
      if (this.programBundle) this.gl.deleteProgram(this.programBundle.program)
    }
    this.gl = null
    this.programBundle = null
    this.vbo = null
    this.ibo = null
  }

  public clear(): void {
    for (const slot of this.slots) {
      slot.active = false
    }
    this.activeCount = 0
  }

  public hasActive(): boolean {
    return this.activeCount > 0
  }

  public getActiveCount(): number {
    return this.activeCount
  }

  private allocSlot(): ParticleSlot {
    for (const s of this.slots) {
      if (!s.active) return s
    }

    let oldest = this.slots[0] ?? createEmptySlot()
    let maxRatio = -1
    for (const s of this.slots) {
      const ratio = s.age / Math.max(0.01, s.duration)
      if (ratio > maxRatio) {
        maxRatio = ratio
        oldest = s
      }
    }
    return oldest
  }

  public emitBurst(spec: ParticleBurstSpec): void {
    const cx = (spec.x ?? 0.5) * this.canvasW
    const cy = (spec.y ?? 0.45) * this.canvasH
    const spread = Math.max(0.2, spec.spread ?? 1.0)
    const customColor = parseHexColor(spec.color)
    const scaleRef = Math.min(this.canvasW, this.canvasH) / 864

    let defaultCount = 16
    let defaultDur = 0.9
    if (spec.kind === 'pages') {
      defaultCount = 18
      defaultDur = 1.15
    } else if (spec.kind === 'rain') {
      defaultCount = 28
      defaultDur = 1.15
    } else if (spec.kind === 'zzz') {
      defaultCount = 5
      defaultDur = 2.0
    }

    const count = Math.max(1, Math.min(64, Math.round(spec.count ?? defaultCount)))
    const baseDur = Math.max(0.2, spec.duration ?? defaultDur)

    for (let i = 0; i < count; i++) {
      const slot = this.allocSlot()
      if (!slot.active) this.activeCount++
      slot.active = true
      slot.kind = spec.kind
      slot.age = 0
      slot.delay = 0
      slot.duration = baseDur * (0.8 + this.rand() * 0.4)

      if (spec.kind === 'pages') {
        const pal = customColor ?? PAGES_PALETTE[i % PAGES_PALETTE.length] ?? [1, 1, 1]
        const angle = (i / count) * Math.PI * 2 + (this.rand() - 0.5) * 0.5
        const speed = (130 + this.rand() * 210) * spread * scaleRef
        slot.shapeId = 0
        slot.x = cx + (this.rand() - 0.5) * 90 * spread * scaleRef
        slot.y = cy + (this.rand() - 0.5) * 140 * spread * scaleRef
        slot.vx = Math.cos(angle) * speed
        slot.vy = Math.sin(angle) * speed * 0.72 - 90 * scaleRef
        slot.gravity = 150 * scaleRef
        slot.drag = 1.6
        slot.sizeX = (22 + this.rand() * 14) * scaleRef
        slot.sizeY = slot.sizeX * 1.32
        slot.rot = this.rand() * Math.PI * 2
        slot.rotSpeed = (this.rand() - 0.5) * 5.2
        slot.flipPhase = this.rand() * Math.PI * 2
        slot.flipSpeed = 5.5 + this.rand() * 4.5
        slot.swayAmp = 28 * scaleRef
        slot.swayFreq = 3.2 + this.rand() * 2.0
        slot.r = pal[0]
        slot.g = pal[1]
        slot.b = pal[2]
        slot.baseAlpha = 0.94
      } else if (spec.kind === 'sparkles') {
        const pal = customColor ?? SPARKLES_PALETTE[i % SPARKLES_PALETTE.length] ?? [1, 1, 1]
        const angle = (i / count) * Math.PI * 2 + (this.rand() - 0.5) * 0.45
        const speed = (95 + this.rand() * 165) * spread * scaleRef
        slot.shapeId = 1
        slot.x = cx + (this.rand() - 0.5) * 48 * spread * scaleRef
        slot.y = cy + (this.rand() - 0.5) * 48 * spread * scaleRef
        slot.vx = Math.cos(angle) * speed
        slot.vy = Math.sin(angle) * speed - 48 * scaleRef
        slot.gravity = -18 * scaleRef
        slot.drag = 2.4
        const sz = (16 + this.rand() * 18) * scaleRef
        slot.sizeX = sz
        slot.sizeY = sz
        slot.rot = (this.rand() - 0.5) * 0.5
        slot.rotSpeed = (this.rand() - 0.5) * 1.6
        slot.flipPhase = this.rand() * Math.PI * 2
        slot.flipSpeed = 9.0 + this.rand() * 4.0
        slot.swayAmp = 0
        slot.swayFreq = 0
        slot.r = pal[0]
        slot.g = pal[1]
        slot.b = pal[2]
        slot.baseAlpha = 0.96
      } else if (spec.kind === 'rain') {
        const pal = customColor ?? RAIN_PALETTE[i % RAIN_PALETTE.length] ?? [0.5, 0.75, 1]
        slot.shapeId = 2
        slot.delay = this.rand() * 0.45
        slot.x = cx + (this.rand() - 0.5) * this.canvasW * 0.72 * spread
        slot.y = Math.max(20, cy - this.canvasH * 0.38) + this.rand() * 90 * scaleRef
        slot.vx = (-36 - this.rand() * 28) * scaleRef
        slot.vy = (390 + this.rand() * 210) * scaleRef
        slot.gravity = 240 * scaleRef
        slot.drag = 0.15
        slot.sizeX = (8 + this.rand() * 4.5) * scaleRef
        slot.sizeY = slot.sizeX * 2.5
        slot.rot = 0.12
        slot.rotSpeed = 0
        slot.flipPhase = 0
        slot.flipSpeed = 0
        slot.swayAmp = 0
        slot.swayFreq = 0
        slot.r = pal[0]
        slot.g = pal[1]
        slot.b = pal[2]
        slot.baseAlpha = 0.78
      } else {
        const pal = customColor ?? ZZZ_PALETTE[i % ZZZ_PALETTE.length] ?? [0.8, 0.85, 1]
        slot.shapeId = 3
        slot.delay = i * 0.24
        slot.x = cx + (this.rand() - 0.5) * 34 * spread * scaleRef
        slot.y = cy + (this.rand() - 0.5) * 20 * scaleRef
        slot.vx = (24 + this.rand() * 18) * scaleRef
        slot.vy = (-62 - this.rand() * 24) * scaleRef
        slot.gravity = -8 * scaleRef
        slot.drag = 0.35
        const sz = (18 + this.rand() * 10) * scaleRef
        slot.sizeX = sz
        slot.sizeY = sz
        slot.rot = -0.14 + this.rand() * 0.28
        slot.rotSpeed = (this.rand() - 0.5) * 0.35
        slot.flipPhase = this.rand() * Math.PI * 2
        slot.flipSpeed = 0
        slot.swayAmp = 18 * scaleRef
        slot.swayFreq = 2.4
        slot.r = pal[0]
        slot.g = pal[1]
        slot.b = pal[2]
        slot.baseAlpha = 0.88
      }
    }
  }

  public step(dtRaw: number): void {
    if (this.activeCount === 0) return
    const dt = Math.max(0, Math.min(0.1, dtRaw))
    let alive = 0

    for (const s of this.slots) {
      if (!s.active) continue

      if (s.delay > 0) {
        s.delay -= dt
        alive++
        continue
      }

      s.age += dt
      if (s.age >= s.duration) {
        s.active = false
        continue
      }

      const damping = Math.exp(-s.drag * dt)
      s.vx *= damping
      s.vy = s.vy * damping + s.gravity * dt
      s.x += s.vx * dt
      s.y += s.vy * dt
      if (s.swayAmp > 0) {
        s.x += Math.cos(s.age * s.swayFreq + s.flipPhase) * s.swayAmp * dt
      }
      s.rot += s.rotSpeed * dt
      s.flipPhase += s.flipSpeed * dt
      alive++
    }

    this.activeCount = alive
  }

  public render(viewportW: number, viewportH: number, view: RenderViewTransform): void {
    const gl = this.gl
    const bundle = this.programBundle
    if (!gl || !bundle || !this.vbo || !this.ibo || this.activeCount === 0) return

    let quadCount = 0
    let offset = 0
    const verts = this.vertices

    for (const s of this.slots) {
      if (!s.active || s.delay > 0) continue

      const t = s.age / s.duration
      const fadeIn = Math.min(1, t / 0.14)
      const fadeOut = Math.max(0, 1 - Math.max(0, (t - 0.62) / 0.38))
      let alpha = s.baseAlpha * fadeIn * fadeOut * fadeOut
      if (alpha <= 0.004) continue

      let scaleX = 1
      let scaleY = 1
      if (s.kind === 'pages') {
        scaleX = 0.28 + 0.72 * Math.abs(Math.cos(s.flipPhase))
        scaleY = 0.82 + 0.25 * fadeIn
      } else if (s.kind === 'sparkles') {
        const pulse = 0.72 + 0.28 * Math.sin(s.flipPhase)
        const pop = fadeIn * (1 - t * 0.25) * pulse
        scaleX = pop
        scaleY = pop
        alpha *= 0.8 + 0.2 * pulse
      } else if (s.kind === 'zzz') {
        const grow = 0.65 + t * 0.6
        scaleX = grow
        scaleY = grow
      }

      const hx = s.sizeX * 0.5 * scaleX
      const hy = s.sizeY * 0.5 * scaleY
      const cos = Math.cos(s.rot)
      const sin = Math.sin(s.rot)

      for (let c = 0; c < 4; c++) {
        const lx = c === 1 || c === 3 ? 1 : -1
        const ly = c >= 2 ? 1 : -1
        const rx = lx * hx
        const ry = ly * hy
        verts[offset++] = s.x + rx * cos - ry * sin
        verts[offset++] = s.y + rx * sin + ry * cos
        verts[offset++] = lx
        verts[offset++] = ly
        verts[offset++] = s.r
        verts[offset++] = s.g
        verts[offset++] = s.b
        verts[offset++] = alpha
        verts[offset++] = s.shapeId
      }
      quadCount++
    }

    if (quadCount === 0) return

    gl.useProgram(bundle.program)
    gl.uniform2f(bundle.uniforms.canvasSize, this.canvasW, this.canvasH)
    gl.uniform2f(bundle.uniforms.viewportSize, viewportW, viewportH)
    gl.uniform1f(bundle.uniforms.zoom, view.zoom)
    gl.uniform2f(bundle.uniforms.pan, view.panX, view.panY)

    gl.disable(gl.STENCIL_TEST)
    gl.colorMask(true, true, true, true)
    gl.enable(gl.BLEND)
    gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)

    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo)
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, verts.subarray(0, offset))
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo)

    const stride = FLOATS_PER_VERT * 4
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, stride, 0)
    gl.enableVertexAttribArray(1)
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, stride, 8)
    gl.enableVertexAttribArray(2)
    gl.vertexAttribPointer(2, 4, gl.FLOAT, false, stride, 16)
    gl.enableVertexAttribArray(3)
    gl.vertexAttribPointer(3, 1, gl.FLOAT, false, stride, 32)

    gl.drawElements(gl.TRIANGLES, quadCount * INDICES_PER_PARTICLE, gl.UNSIGNED_SHORT, 0)

    gl.disableVertexAttribArray(2)
    gl.disableVertexAttribArray(3)
    gl.bindBuffer(gl.ARRAY_BUFFER, null)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null)
  }
}
