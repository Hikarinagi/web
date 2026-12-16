import { DEFAULT_VIEW_TRANSFORM, THEME_LIGHTING_PRESETS } from '../schema/defaults.js'
import type {
  ArtMeshRuntimeView,
  HitTestResult,
  ILive2DRenderer,
  Live2DModelRuntimeView,
  Live2DRendererOptions,
  PartBlendMode,
  ParticleBurstSpec,
  RenderFrameState,
  RenderFrameStats,
  RenderViewTransform,
  ThemeLightingConfig,
} from '../schema/types.js'
import {
  AtlasResourceCache,
  getModelCacheKey,
  type AlphaMaskBuffer,
  type LoadedAtlasPack,
} from './atlasLoader.js'
import { clientToCanvas, hitTestModel } from './hitTester.js'
import { ParticleSystem } from './particlePass.js'
import { createMeshProgram, isWebGL2, type GlContext, type MeshProgramBundle } from './shaders.js'

const FLOATS_PER_VERT = 16
const BYTES_PER_VERT = FLOATS_PER_VERT * 4
const MAX_BATCH_VERTS = 65535
const INITIAL_BATCH_VERTS = 4096
const INITIAL_BATCH_INDICES = 16384
const MASK_CHANNEL_SLOTS = 4

const CHANNEL_VECS: readonly (readonly [number, number, number, number])[] = [
  [1, 0, 0, 0],
  [0, 1, 0, 0],
  [0, 0, 1, 0],
  [0, 0, 0, 1],
]

interface MaskGroupSlot {
  readonly key: string
  readonly maskIndices: Int32Array
  readonly hasValidMask: boolean
}

export interface WebGLRendererHooks {
  readonly onContextLost?: () => void
  readonly onContextRestored?: () => void
}

const EMPTY_HIT: HitTestResult = {
  hit: false,
  hitAreaId: null,
  hitAreaName: null,
  meshId: null,
  canvasX: 0,
  canvasY: 0,
}

const EMPTY_STATS: RenderFrameStats = {
  drawCalls: 0,
  maskPasses: 0,
  batches: 0,
  triangles: 0,
  vertices: 0,
}

function makeMaskKey(indices: Int32Array): string {
  if (indices.length === 1) return `${indices[0]!}`
  let out = `${indices[0]!}`
  for (let i = 1; i < indices.length; i++) out += `,${indices[i]!}`
  return out
}

export class WebGL2Live2DRenderer implements ILive2DRenderer {
  private readonly options: Live2DRendererOptions
  private readonly hooks: WebGLRendererHooks
  private readonly atlasCache: AtlasResourceCache
  private readonly particles = new ParticleSystem()
  private readonly maxModelCache: number

  private canvas: HTMLCanvasElement | null = null
  private gl: GlContext | null = null
  private gl2 = false
  private vaoExt: OES_vertex_array_object | null = null
  private meshProgram: MeshProgramBundle | null = null
  private contextLost = false
  private disposed = false
  private loadVersion = 0

  private batchVbo: WebGLBuffer | null = null
  private batchIbo: WebGLBuffer | null = null
  private batchVao: WebGLVertexArrayObject | WebGLVertexArrayObjectOES | null = null
  private batchVerts = new Float32Array(INITIAL_BATCH_VERTS * FLOATS_PER_VERT)
  private batchIndices = new Uint16Array(INITIAL_BATCH_INDICES)
  private gpuVboCapacity = 0
  private gpuIboCapacity = 0
  private batchVertCount = 0
  private batchIndexCount = 0

  private batchTexture: WebGLTexture | null = null
  private batchTexW = 1
  private batchTexH = 1
  private batchBlend: PartBlendMode = 'normal'
  private batchCulling = false
  private batchMirrored = false
  private batchMaskSlot = -1
  private batchInvertMask = false
  private batchMode: 0 | 2 = 0

  private activeModel: Live2DModelRuntimeView | null = null
  private activePack: LoadedAtlasPack | null = null
  private activeAlphaMasks: (AlphaMaskBuffer | null)[] = []
  private lastModel: Live2DModelRuntimeView | null = null
  private lastBaseUrl: string | undefined = undefined

  private lighting: ThemeLightingConfig = THEME_LIGHTING_PRESETS.light
  private lastView: RenderViewTransform = DEFAULT_VIEW_TRANSFORM
  private lastMasterAlpha = 1
  private lastRenderTime = 0
  private logicalW = 0
  private logicalH = 0
  private displayW = 1
  private displayH = 1
  private overrideDpr: number | undefined

  private boundBlend: PartBlendMode | null = null
  private cullEnabled = false
  private frontFaceCCW = false
  private boundTexture: WebGLTexture | null = null
  private maskFbo: WebGLFramebuffer | null = null
  private maskTexture: WebGLTexture | null = null
  private maskWidth = 0
  private maskHeight = 0
  private maskBound = false

  private frameDrawCalls = 0
  private frameMaskPasses = 0
  private frameBatches = 0
  private frameTriangles = 0
  private frameVertices = 0
  private lastStats: RenderFrameStats = EMPTY_STATS

  private readonly onContextLost = (e: Event): void => {
    e.preventDefault()
    this.contextLost = true
    this.loadVersion++
    this.clearGpuState(true)
    this.hooks.onContextLost?.()
  }

  private readonly onContextRestored = (): void => {
    if (this.disposed || !this.canvas) return
    this.contextLost = false
    this.initContext(this.canvas)
    if (this.lastModel) {
      void this.loadModel(this.lastModel, this.lastBaseUrl)
    }
    this.hooks.onContextRestored?.()
  }

  constructor(options: Live2DRendererOptions = {}, hooks: WebGLRendererHooks = {}) {
    this.options = options
    this.hooks = hooks
    this.overrideDpr = options.dpr
    this.maxModelCache = Math.max(1, options.maxCacheEntries ?? 3)
    this.atlasCache = new AtlasResourceCache(this.maxModelCache)
  }

  public attach(canvas: HTMLCanvasElement): void {
    if (this.canvas === canvas && this.gl && !this.contextLost) return
    if (this.canvas) {
      this.canvas.removeEventListener('webglcontextlost', this.onContextLost)
      this.canvas.removeEventListener('webglcontextrestored', this.onContextRestored)
      this.clearGpuState(this.contextLost)
    }
    this.disposed = false
    this.contextLost = false
    this.canvas = canvas
    canvas.addEventListener('webglcontextlost', this.onContextLost)
    canvas.addEventListener('webglcontextrestored', this.onContextRestored)
    this.initContext(canvas)
  }

  private initContext(canvas: HTMLCanvasElement): void {
    const attrs: WebGLContextAttributes = {
      alpha: true,
      antialias: this.options.antialias ?? true,
      premultipliedAlpha: this.options.premultipliedAlpha ?? true,
      stencil: false,
      preserveDrawingBuffer: false,
    }
    const gl2Ctx = canvas.getContext('webgl2', attrs)
    const gl: GlContext | null = gl2Ctx ?? canvas.getContext('webgl', attrs)
    if (!gl) throw new Error('WebGL2 and WebGL1 are not supported in this environment')

    this.gl = gl
    this.gl2 = isWebGL2(gl)
    this.vaoExt = this.gl2 ? null : gl.getExtension('OES_vertex_array_object')
    this.meshProgram = createMeshProgram(gl, this.gl2)
    this.initBatchBuffers(gl)
    this.particles.attachGl(gl, this.gl2)
    gl.disable(gl.DEPTH_TEST)

    gl.frontFace(gl.CW)
    gl.cullFace(gl.BACK)
    this.resetGlCache()
  }

  private initBatchBuffers(gl: GlContext): void {
    this.bindVao(null)
    const vbo = gl.createBuffer()
    const ibo = gl.createBuffer()
    if (!vbo || !ibo) {
      if (vbo) gl.deleteBuffer(vbo)
      if (ibo) gl.deleteBuffer(ibo)
      throw new Error('Failed to create batch WebGL buffers')
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
    gl.bufferData(gl.ARRAY_BUFFER, this.batchVerts.byteLength, gl.DYNAMIC_DRAW)
    this.gpuVboCapacity = this.batchVerts.length

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, this.batchIndices.byteLength, gl.DYNAMIC_DRAW)
    this.gpuIboCapacity = this.batchIndices.length

    let vao: WebGLVertexArrayObject | WebGLVertexArrayObjectOES | null = null
    if (this.gl2) {
      vao = (gl as WebGL2RenderingContext).createVertexArray()
    } else if (this.vaoExt) {
      vao = this.vaoExt.createVertexArrayOES()
    }

    if (vao) {
      this.bindVao(vao)
      this.bindBatchAttribs(gl, vbo, ibo)
      this.bindVao(null)
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, null)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null)
    this.batchVbo = vbo
    this.batchIbo = ibo
    this.batchVao = vao
  }

  private bindBatchAttribs(gl: GlContext, vbo: WebGLBuffer, ibo: WebGLBuffer): void {
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, BYTES_PER_VERT, 0)
    gl.enableVertexAttribArray(1)
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, BYTES_PER_VERT, 8)
    gl.enableVertexAttribArray(2)
    gl.vertexAttribPointer(2, 4, gl.FLOAT, false, BYTES_PER_VERT, 16)
    gl.enableVertexAttribArray(3)
    gl.vertexAttribPointer(3, 4, gl.FLOAT, false, BYTES_PER_VERT, 32)
    gl.enableVertexAttribArray(4)
    gl.vertexAttribPointer(4, 4, gl.FLOAT, false, BYTES_PER_VERT, 48)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo)
  }

  private releaseBatchBuffers(contextLost: boolean): void {
    const gl = this.gl
    if (gl && !contextLost) {
      this.bindVao(null)
      if (this.batchVao) {
        if (this.gl2) {
          ;(gl as WebGL2RenderingContext).deleteVertexArray(this.batchVao as WebGLVertexArrayObject)
        } else if (this.vaoExt) {
          this.vaoExt.deleteVertexArrayOES(this.batchVao as WebGLVertexArrayObjectOES)
        }
      }
      if (this.batchVbo) gl.deleteBuffer(this.batchVbo)
      if (this.batchIbo) gl.deleteBuffer(this.batchIbo)
    }
    this.batchVao = null
    this.batchVbo = null
    this.batchIbo = null
    this.gpuVboCapacity = 0
    this.gpuIboCapacity = 0
    this.batchVertCount = 0
    this.batchIndexCount = 0
  }

  private resetGlCache(): void {
    this.boundBlend = null
    this.cullEnabled = false
    this.frontFaceCCW = false
    this.boundTexture = null
    this.maskBound = false
  }

  private ensureMaskFbo(width: number, height: number): boolean {
    const gl = this.gl
    if (!gl) return false
    const w = Math.max(1, width)
    const h = Math.max(1, height)
    if (this.maskFbo && this.maskTexture && this.maskWidth === w && this.maskHeight === h) {
      return true
    }
    this.releaseMaskFbo(false)

    const tex = gl.createTexture()
    const fbo = gl.createFramebuffer()
    if (!tex || !fbo) {
      if (tex) gl.deleteTexture(tex)
      if (fbo) gl.deleteFramebuffer(fbo)
      return false
    }

    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
    gl.bindTexture(gl.TEXTURE_2D, null)

    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
    const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.activeTexture(gl.TEXTURE0)

    if (status !== gl.FRAMEBUFFER_COMPLETE) {
      gl.deleteFramebuffer(fbo)
      gl.deleteTexture(tex)
      return false
    }

    this.maskFbo = fbo
    this.maskTexture = tex
    this.maskWidth = w
    this.maskHeight = h
    this.maskBound = false
    return true
  }

  private releaseMaskFbo(contextLost: boolean): void {
    const gl = this.gl
    if (gl && !contextLost) {
      if (this.maskBound) {
        gl.activeTexture(gl.TEXTURE1)
        gl.bindTexture(gl.TEXTURE_2D, null)
        gl.activeTexture(gl.TEXTURE0)
      }
      if (this.maskFbo) gl.deleteFramebuffer(this.maskFbo)
      if (this.maskTexture) gl.deleteTexture(this.maskTexture)
    }
    this.maskFbo = null
    this.maskTexture = null
    this.maskWidth = 0
    this.maskHeight = 0
    this.maskBound = false
  }

  private bindVao(vao: WebGLVertexArrayObject | WebGLVertexArrayObjectOES | null): void {
    const gl = this.gl
    if (!gl) return
    if (this.gl2) {
      ;(gl as WebGL2RenderingContext).bindVertexArray(vao as WebGLVertexArrayObject | null)
    } else if (this.vaoExt) {
      this.vaoExt.bindVertexArrayOES(vao as WebGLVertexArrayObjectOES | null)
    }
  }

  private clearGpuState(contextLost: boolean): void {
    const gl = this.gl
    this.activeModel = null
    this.activePack = null
    this.activeAlphaMasks = []
    this.releaseBatchBuffers(contextLost)
    this.atlasCache.clear(gl, contextLost)
    this.particles.releaseGl(contextLost)
    this.releaseMaskFbo(contextLost)
    if (gl && !contextLost && this.meshProgram) {
      gl.deleteProgram(this.meshProgram.program)
    }
    this.meshProgram = null
    this.resetGlCache()
  }

  public async loadModel(model: Live2DModelRuntimeView, baseUrl?: string): Promise<void> {
    this.lastModel = model
    this.lastBaseUrl = baseUrl
    this.particles.setCanvasSize(model.spec.canvasWidth, model.spec.canvasHeight)

    if (this.disposed || this.contextLost || !this.gl) return

    const version = ++this.loadVersion
    const key = getModelCacheKey(model.spec)
    const pack = await this.atlasCache.loadPack(
      this.gl,
      this.gl2,
      key,
      model.spec.textures,
      baseUrl,
      () => this.disposed || this.contextLost || version !== this.loadVersion,
    )
    if (!pack || this.disposed || this.contextLost || version !== this.loadVersion) return

    this.activeModel = model
    this.activePack = pack
    this.activeAlphaMasks = pack.pages.map(p => p.alphaMask)
    this.resetGlCache()
  }

  public resize(width: number, height: number, dpr?: number): void {
    this.logicalW = Math.max(1, Math.floor(width))
    this.logicalH = Math.max(1, Math.floor(height))
    if (dpr !== undefined) this.overrideDpr = dpr
    this.syncCanvasSize()
  }

  private syncCanvasSize(): void {
    if (!this.canvas) {
      this.displayW = 1
      this.displayH = 1
      return
    }
    const winDpr =
      this.canvas.ownerDocument?.defaultView?.devicePixelRatio ??
      (typeof window !== 'undefined' ? window.devicePixelRatio : 1)
    const dpr = Math.max(1, Math.min(2, this.overrideDpr ?? winDpr ?? 1))
    const cssW = this.logicalW > 0 ? this.logicalW : this.canvas.clientWidth || this.canvas.width
    const cssH = this.logicalH > 0 ? this.logicalH : this.canvas.clientHeight || this.canvas.height
    const displayW = Math.max(1, Math.floor(cssW * dpr))
    const displayH = Math.max(1, Math.floor(cssH * dpr))
    if (this.canvas.width !== displayW || this.canvas.height !== displayH) {
      this.canvas.width = displayW
      this.canvas.height = displayH
    }
    this.displayW = displayW
    this.displayH = displayH
  }

  private setCulling(enabled: boolean, mirrored = false): void {
    const gl = this.gl
    if (!gl) return
    if (this.cullEnabled !== enabled) {
      if (enabled) gl.enable(gl.CULL_FACE)
      else gl.disable(gl.CULL_FACE)
      this.cullEnabled = enabled
    }
    if (enabled && this.frontFaceCCW !== mirrored) {
      gl.frontFace(mirrored ? gl.CCW : gl.CW)
      this.frontFaceCCW = mirrored
    }
  }

  private setBlendMode(mode: PartBlendMode): void {
    const gl = this.gl
    if (!gl || this.boundBlend === mode) return
    gl.enable(gl.BLEND)
    if (mode === 'multiply') {
      gl.blendFuncSeparate(gl.DST_COLOR, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE)
    } else if (mode === 'additive') {
      gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE)
    } else {
      gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    }
    this.boundBlend = mode
  }

  private ensureBatchCapacity(vertCount: number, indexCount: number): void {
    const neededFloats = vertCount * FLOATS_PER_VERT
    if (neededFloats > this.batchVerts.length) {
      let cap = this.batchVerts.length
      while (cap < neededFloats) cap *= 2
      const next = new Float32Array(cap)
      next.set(this.batchVerts.subarray(0, this.batchVertCount * FLOATS_PER_VERT))
      this.batchVerts = next
    }
    if (indexCount > this.batchIndices.length) {
      let cap = this.batchIndices.length
      while (cap < indexCount) cap *= 2
      const next = new Uint16Array(cap)
      next.set(this.batchIndices.subarray(0, this.batchIndexCount))
      this.batchIndices = next
    }
  }

  private flushBatch(): void {
    if (this.batchIndexCount === 0) return
    const gl = this.gl
    const prog = this.meshProgram
    if (!gl || !prog || !this.batchVbo || !this.batchIbo || !this.batchTexture) {
      this.batchVertCount = 0
      this.batchIndexCount = 0
      return
    }

    if (this.batchVao) {
      this.bindVao(this.batchVao)
    } else {
      this.bindBatchAttribs(gl, this.batchVbo, this.batchIbo)
    }

    const vertFloats = this.batchVertCount * FLOATS_PER_VERT
    gl.bindBuffer(gl.ARRAY_BUFFER, this.batchVbo)
    if (this.batchVerts.length > this.gpuVboCapacity) {
      gl.bufferData(gl.ARRAY_BUFFER, this.batchVerts, gl.DYNAMIC_DRAW)
      this.gpuVboCapacity = this.batchVerts.length
    } else {
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.batchVerts.subarray(0, vertFloats))
    }

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.batchIbo)
    if (this.batchIndices.length > this.gpuIboCapacity) {
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, this.batchIndices, gl.DYNAMIC_DRAW)
      this.gpuIboCapacity = this.batchIndices.length
    } else {
      gl.bufferSubData(
        gl.ELEMENT_ARRAY_BUFFER,
        0,
        this.batchIndices.subarray(0, this.batchIndexCount),
      )
    }

    if (this.boundTexture !== this.batchTexture) {
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, this.batchTexture)
      this.boundTexture = this.batchTexture
    }

    this.setBlendMode(this.batchBlend)
    this.setCulling(this.batchCulling, this.batchMirrored)

    const u = prog.uniforms
    gl.uniform2f(u.texelSize, 1 / Math.max(1, this.batchTexW), 1 / Math.max(1, this.batchTexH))
    if (this.batchMaskSlot >= 0 && this.batchMode === 0) {
      const ch = CHANNEL_VECS[this.batchMaskSlot]!
      gl.uniform4f(u.maskChannel, ch[0], ch[1], ch[2], ch[3])
      gl.uniform1i(u.invertMask, this.batchInvertMask ? 1 : 0)
    } else {
      gl.uniform4f(u.maskChannel, 0, 0, 0, 0)
      gl.uniform1i(u.invertMask, 0)
    }
    gl.uniform1i(u.mode, this.batchMode)

    gl.drawElements(gl.TRIANGLES, this.batchIndexCount, gl.UNSIGNED_SHORT, 0)

    this.frameDrawCalls++
    this.frameBatches++
    this.frameTriangles += this.batchIndexCount / 3
    this.frameVertices += this.batchVertCount
    this.batchVertCount = 0
    this.batchIndexCount = 0
  }

  private enqueueMesh(
    mesh: ArtMeshRuntimeView,
    pack: LoadedAtlasPack,
    opacity: number,
    blendMode: PartBlendMode,
    maskSlot: number,
    invertMask: boolean,
    mode: 0 | 2,
  ): void {
    const page = pack.pages[mesh.textureIndex]
    if (!page || mesh.indices.length === 0) return

    const canMerge =
      this.batchIndexCount > 0 &&
      this.batchTexture === page.texture &&
      this.batchBlend === blendMode &&
      this.batchCulling === mesh.culling &&
      (!mesh.culling || this.batchMirrored === mesh.mirrored) &&
      this.batchMaskSlot === maskSlot &&
      (maskSlot < 0 || this.batchInvertMask === invertMask) &&
      this.batchMode === mode &&
      this.batchVertCount + mesh.vertexCount <= MAX_BATCH_VERTS

    if (!canMerge) {
      this.flushBatch()
      this.batchTexture = page.texture
      this.batchTexW = page.width
      this.batchTexH = page.height
      this.batchBlend = blendMode
      this.batchCulling = mesh.culling
      this.batchMirrored = mesh.mirrored
      this.batchMaskSlot = maskSlot
      this.batchInvertMask = invertMask
      this.batchMode = mode
    }

    const baseVertex = this.batchVertCount
    const nextVertCount = baseVertex + mesh.vertexCount
    const nextIndexCount = this.batchIndexCount + mesh.indices.length
    this.ensureBatchCapacity(nextVertCount, nextIndexCount)

    const dst = this.batchVerts
    const pos = mesh.deformedPositions
    const uvs = mesh.uvs
    const uvMinU = mesh.uvMinU
    const uvMinV = mesh.uvMinV
    const uvMaxU = mesh.uvMaxU
    const uvMaxV = mesh.uvMaxV
    const mulR = mode === 2 ? 1 : mesh.multiplyColor[0]!
    const mulG = mode === 2 ? 1 : mesh.multiplyColor[1]!
    const mulB = mode === 2 ? 1 : mesh.multiplyColor[2]!
    const mulA = mode === 2 ? opacity : mesh.multiplyColor[3]! * opacity
    const scrR = mode === 2 ? 0 : mesh.screenColor[0]!
    const scrG = mode === 2 ? 0 : mesh.screenColor[1]!
    const scrB = mode === 2 ? 0 : mesh.screenColor[2]!
    const scrA = mode === 2 ? 1 : mesh.screenColor[3]!

    let ptr = baseVertex * FLOATS_PER_VERT
    const vc = mesh.vertexCount
    for (let v = 0; v < vc; v++) {
      const pOff = v * 2
      dst[ptr++] = pos[pOff]!
      dst[ptr++] = pos[pOff + 1]!
      dst[ptr++] = uvs[pOff]!
      dst[ptr++] = uvs[pOff + 1]!
      dst[ptr++] = uvMinU
      dst[ptr++] = uvMinV
      dst[ptr++] = uvMaxU
      dst[ptr++] = uvMaxV
      dst[ptr++] = mulR
      dst[ptr++] = mulG
      dst[ptr++] = mulB
      dst[ptr++] = mulA
      dst[ptr++] = scrR
      dst[ptr++] = scrG
      dst[ptr++] = scrB
      dst[ptr++] = scrA
    }

    const idxDst = this.batchIndices
    const idxSrc = mesh.indices
    let iPtr = this.batchIndexCount
    for (let i = 0; i < idxSrc.length; i++) {
      idxDst[iPtr++] = idxSrc[i]! + baseVertex
    }

    this.batchVertCount = nextVertCount
    this.batchIndexCount = nextIndexCount
    mesh.bufferDirty = false
  }

  private bakeMaskAtlas(
    model: Live2DModelRuntimeView,
    pack: LoadedAtlasPack,
    startOrderIdx: number,
    masterAlpha: number,
  ): MaskGroupSlot[] {
    const gl = this.gl
    if (!gl || !this.maskFbo) return []

    const order = model.drawOrderIndices
    const groups: MaskGroupSlot[] = []
    const seen = new Set<string>()

    for (let o = startOrderIdx; o < order.length && groups.length < MASK_CHANNEL_SLOTS; o++) {
      const mesh = model.meshes[order[o]!]
      if (!mesh || mesh.maskIndices.length === 0) continue
      if (mesh.liveOpacity * masterAlpha <= 0.004) continue
      const key = makeMaskKey(mesh.maskIndices)
      if (seen.has(key)) continue
      seen.add(key)
      let valid = false
      for (let m = 0; m < mesh.maskIndices.length; m++) {
        const maskIdx = mesh.maskIndices[m]!
        if (maskIdx >= 0 && model.meshes[maskIdx]) {
          valid = true
          break
        }
      }
      groups.push({ key, maskIndices: mesh.maskIndices, hasValidMask: valid })
    }

    if (groups.length === 0) return groups

    this.flushBatch()
    if (this.maskBound) {
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D, null)
      gl.activeTexture(gl.TEXTURE0)
      this.maskBound = false
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.maskFbo)
    gl.viewport(0, 0, this.maskWidth, this.maskHeight)
    gl.colorMask(true, true, true, true)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    this.frameMaskPasses++

    for (let c = 0; c < groups.length; c++) {
      const group = groups[c]!
      if (!group.hasValidMask) continue
      gl.colorMask(c === 0, c === 1, c === 2, c === 3)
      for (let m = 0; m < group.maskIndices.length; m++) {
        const maskIdx = group.maskIndices[m]!
        const maskMesh = maskIdx >= 0 ? model.meshes[maskIdx] : undefined
        if (!maskMesh) continue
        this.enqueueMesh(maskMesh, pack, 1, 'normal', -1, false, 2)
      }
      this.flushBatch()
    }

    gl.colorMask(true, true, true, true)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, this.displayW, this.displayH)

    if (this.maskTexture) {
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D, this.maskTexture)
      gl.activeTexture(gl.TEXTURE0)
      this.maskBound = true
    }

    return groups
  }

  public render(state: RenderFrameState, dt?: number): void {
    if (this.disposed || this.contextLost || !this.gl || !this.meshProgram) return
    const gl = this.gl
    const model = this.activeModel
    const pack = this.activePack
    const view = state.view ?? DEFAULT_VIEW_TRANSFORM
    this.lastView = view

    const stepDt =
      dt !== undefined
        ? Math.max(0, Math.min(0.1, dt))
        : this.lastRenderTime > 0
          ? Math.max(0, Math.min(0.1, state.time - this.lastRenderTime))
          : 0
    this.lastRenderTime = state.time
    this.particles.step(stepDt)

    this.frameDrawCalls = 0
    this.frameMaskPasses = 0
    this.frameBatches = 0
    this.frameTriangles = 0
    this.frameVertices = 0
    this.batchVertCount = 0
    this.batchIndexCount = 0

    this.syncCanvasSize()
    this.setCulling(false)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, this.displayW, this.displayH)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)

    const masterAlpha = Math.max(0, Math.min(1, state.masterAlpha))
    this.lastMasterAlpha = masterAlpha

    if (model && pack && masterAlpha > 0.002) {
      const lighting = state.lighting ?? this.lighting
      this.lighting = lighting

      const prog = this.meshProgram
      const u = prog.uniforms
      gl.useProgram(prog.program)
      gl.uniform2f(u.canvasSize, model.spec.canvasWidth, model.spec.canvasHeight)
      gl.uniform2f(u.viewportSize, this.displayW, this.displayH)
      gl.uniform1f(u.zoom, view.zoom)
      gl.uniform2f(u.pan, view.panX, view.panY)
      gl.uniform1i(u.tex, 0)
      gl.uniform1i(u.maskTex, 1)
      gl.uniform4f(u.maskChannel, 0, 0, 0, 0)
      gl.uniform1i(u.invertMask, 0)
      gl.uniform3f(
        u.ambientTint,
        lighting.ambientTint[0],
        lighting.ambientTint[1],
        lighting.ambientTint[2],
      )
      gl.uniform1f(u.brightness, lighting.brightness)
      gl.uniform1f(u.saturation, lighting.saturation)
      gl.uniform3f(u.rimColor, lighting.rimColor[0], lighting.rimColor[1], lighting.rimColor[2])
      gl.uniform1f(u.rimStrength, lighting.rimStrength)

      let activeSlots: MaskGroupSlot[] = []
      const order = model.drawOrderIndices

      for (let o = 0; o < order.length; o++) {
        const meshIdx = order[o]!
        const mesh = model.meshes[meshIdx]
        if (!mesh) continue
        const effOpacity = mesh.liveOpacity * masterAlpha
        if (effOpacity <= 0.004) continue

        if (mesh.maskIndices.length > 0 && this.ensureMaskFbo(this.displayW, this.displayH)) {
          const key = makeMaskKey(mesh.maskIndices)
          let slotIdx = -1
          for (let s = 0; s < activeSlots.length; s++) {
            if (activeSlots[s]!.key === key) {
              slotIdx = s
              break
            }
          }
          if (slotIdx < 0) {
            activeSlots = this.bakeMaskAtlas(model, pack, o, masterAlpha)
            for (let s = 0; s < activeSlots.length; s++) {
              if (activeSlots[s]!.key === key) {
                slotIdx = s
                break
              }
            }
          }
          if (slotIdx >= 0) {
            const slot = activeSlots[slotIdx]!
            if (slot.hasValidMask || mesh.invertMask) {
              this.enqueueMesh(mesh, pack, effOpacity, mesh.blendMode, slotIdx, mesh.invertMask, 0)
            }
          }
        } else {
          this.enqueueMesh(mesh, pack, effOpacity, mesh.blendMode, -1, false, 0)
        }
      }

      this.flushBatch()

      if (this.maskBound) {
        gl.activeTexture(gl.TEXTURE1)
        gl.bindTexture(gl.TEXTURE_2D, null)
        gl.activeTexture(gl.TEXTURE0)
        this.maskBound = false
      }
      this.bindVao(null)
    }

    if (this.particles.hasActive()) {
      this.setCulling(false)
      this.boundBlend = null
      this.boundTexture = null
      this.particles.render(this.displayW, this.displayH, view)
    }

    this.lastStats = {
      drawCalls: this.frameDrawCalls,
      maskPasses: this.frameMaskPasses,
      batches: this.frameBatches,
      triangles: this.frameTriangles,
      vertices: this.frameVertices,
    }
  }

  public getLastFrameStats(): RenderFrameStats {
    return this.lastStats
  }

  public emitBurst(spec: ParticleBurstSpec): void {
    this.particles.emitBurst(spec)
  }

  public hasActiveParticles(): boolean {
    return this.particles.hasActive()
  }

  public hitTest(clientX: number, clientY: number): HitTestResult {
    if (!this.canvas || !this.activeModel || this.lastMasterAlpha <= 0.05) {
      return EMPTY_HIT
    }
    const rect = this.canvas.getBoundingClientRect()
    const proj = clientToCanvas(
      clientX,
      clientY,
      rect,
      this.activeModel.spec.canvasWidth,
      this.activeModel.spec.canvasHeight,
      this.lastView,
    )
    if (!proj.inside) {
      return {
        hit: false,
        hitAreaId: null,
        hitAreaName: null,
        meshId: null,
        canvasX: proj.canvasX,
        canvasY: proj.canvasY,
      }
    }
    return hitTestModel(proj.canvasX, proj.canvasY, this.activeModel, this.activeAlphaMasks)
  }

  public setLighting(lighting: ThemeLightingConfig): void {
    this.lighting = lighting
  }

  public isContextReady(): boolean {
    return !this.disposed && !this.contextLost && this.gl !== null && this.meshProgram !== null
  }

  public dispose(): void {
    if (this.disposed) return
    this.disposed = true
    this.loadVersion++
    if (this.canvas) {
      this.canvas.removeEventListener('webglcontextlost', this.onContextLost)
      this.canvas.removeEventListener('webglcontextrestored', this.onContextRestored)
    }
    this.clearGpuState(this.contextLost)
    this.gl = null
    this.vaoExt = null
    this.canvas = null
    this.lastModel = null
  }
}
