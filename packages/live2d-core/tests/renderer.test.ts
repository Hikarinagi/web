import { afterEach, describe, expect, it, vi } from 'vitest'
import { Live2DController } from '../src/controller/controller.js'
import { Live2DModel } from '../src/model/live2dModel.js'
import {
  getModelCacheKey,
  resolveTextureUrl,
  type AlphaMaskBuffer,
} from '../src/renderer/atlasLoader.js'
import { clientToCanvas, hitTestModel } from '../src/renderer/hitTester.js'
import { Live2DRuntime } from '../src/renderer/scheduler.js'
import { WebGL2Live2DRenderer } from '../src/renderer/webglRenderer.js'
import { DEFAULT_VIEW_TRANSFORM, THEME_LIGHTING_PRESETS } from '../src/schema/defaults.js'
import type { ArtMeshSpec, Live2DModelSpec } from '../src/schema/types.js'
import { createSampleModel } from './fixtures/sampleModel.js'

interface MockDrawRecord {
  readonly mode: number
  readonly count: number
  readonly maskChannel: [number, number, number, number]
  readonly invertMask: number
  readonly colorMask: [boolean, boolean, boolean, boolean]
  readonly framebufferBound: boolean
  readonly cullEnabled: boolean
  readonly vertices: Float32Array
}

function createMockGl(isGl2: boolean) {
  let cullEnabled = false
  let currentFrontFace = 0x0901
  let currentFbo: unknown = null
  let currentColorMask: [boolean, boolean, boolean, boolean] = [true, true, true, true]
  let lastArrayBuffer = new Float32Array(0)
  let fboClearCount = 0
  const uniformValues = new Map<string, number[]>()
  const drawLog: MockDrawRecord[] = []

  const gl: Record<string, unknown> = {
    CW: 0x0900,
    CCW: 0x0901,
    BACK: 0x0405,
    ARRAY_BUFFER: 0x8892,
    ELEMENT_ARRAY_BUFFER: 0x8893,
    STATIC_DRAW: 0x88e4,
    DYNAMIC_DRAW: 0x88e8,
    FLOAT: 0x1406,
    UNSIGNED_SHORT: 0x1403,
    UNSIGNED_BYTE: 0x1401,
    TRIANGLES: 0x0004,
    POINTS: 0x0000,
    TEXTURE0: 0x84c0,
    TEXTURE1: 0x84c1,
    TEXTURE_2D: 0x0de1,
    FRAMEBUFFER: 0x8d40,
    COLOR_ATTACHMENT0: 0x8ce0,
    FRAMEBUFFER_COMPLETE: 0x8cd5,
    RGBA: 0x1908,
    TEXTURE_MIN_FILTER: 0x2801,
    TEXTURE_MAG_FILTER: 0x2800,
    TEXTURE_WRAP_S: 0x2802,
    TEXTURE_WRAP_T: 0x2803,
    LINEAR: 0x2601,
    LINEAR_MIPMAP_LINEAR: 0x2703,
    CLAMP_TO_EDGE: 0x812f,
    UNPACK_PREMULTIPLY_ALPHA_WEBGL: 0x9241,
    UNPACK_FLIP_Y_WEBGL: 0x9240,
    VERTEX_SHADER: 0x8b31,
    FRAGMENT_SHADER: 0x8b30,
    COMPILE_STATUS: 0x8b81,
    LINK_STATUS: 0x8b82,
    BLEND: 0x0be2,
    CULL_FACE: 0x0b44,
    DEPTH_TEST: 0x0b71,
    COLOR_BUFFER_BIT: 0x4000,
    ONE: 1,
    ZERO: 0,
    DST_COLOR: 0x0306,
    ONE_MINUS_SRC_ALPHA: 0x0303,

    createShader: vi.fn(() => ({})),
    shaderSource: vi.fn(),
    compileShader: vi.fn(),
    getShaderParameter: vi.fn(() => true),
    getShaderInfoLog: vi.fn(() => ''),
    deleteShader: vi.fn(),
    createProgram: vi.fn(() => ({})),
    attachShader: vi.fn(),
    bindAttribLocation: vi.fn(),
    linkProgram: vi.fn(),
    getProgramParameter: vi.fn(() => true),
    getProgramInfoLog: vi.fn(() => ''),
    deleteProgram: vi.fn(),
    useProgram: vi.fn(),
    getUniformLocation: vi.fn((_prog: unknown, name: string) => ({ name })),
    createBuffer: vi.fn(() => ({})),
    bindBuffer: vi.fn(),
    bufferData: vi.fn((target: number, data: unknown) => {
      if (target === 0x8892 && data instanceof Float32Array) {
        lastArrayBuffer = new Float32Array(data)
      }
    }),
    bufferSubData: vi.fn((target: number, _offset: number, data: unknown) => {
      if (target === 0x8892 && data instanceof Float32Array) {
        lastArrayBuffer = new Float32Array(data)
      }
    }),
    deleteBuffer: vi.fn(),
    enableVertexAttribArray: vi.fn(),
    vertexAttribPointer: vi.fn(),
    createTexture: vi.fn(() => ({})),
    activeTexture: vi.fn(),
    bindTexture: vi.fn(),
    pixelStorei: vi.fn(),
    texParameteri: vi.fn(),
    texImage2D: vi.fn(),
    generateMipmap: vi.fn(),
    deleteTexture: vi.fn(),
    createFramebuffer: vi.fn(() => ({})),
    bindFramebuffer: vi.fn((_target: number, fbo: unknown) => {
      currentFbo = fbo
    }),
    framebufferTexture2D: vi.fn(),
    checkFramebufferStatus: vi.fn(() => 0x8cd5),
    deleteFramebuffer: vi.fn(),
    colorMask: vi.fn((r: boolean, g: boolean, b: boolean, a: boolean) => {
      currentColorMask = [r, g, b, a]
    }),
    viewport: vi.fn(),
    clearColor: vi.fn(),
    clear: vi.fn(() => {
      if (currentFbo !== null) fboClearCount++
    }),
    frontFace: vi.fn((mode: number) => {
      currentFrontFace = mode
    }),
    cullFace: vi.fn(),
    blendFuncSeparate: vi.fn(),
    disable: vi.fn((cap: number) => {
      if (cap === 0x0b44) cullEnabled = false
    }),
    enable: vi.fn((cap: number) => {
      if (cap === 0x0b44) cullEnabled = true
    }),
    uniform1i: vi.fn((loc: { name: string } | null, v: number) => {
      if (loc) uniformValues.set(loc.name, [v])
    }),
    uniform1f: vi.fn((loc: { name: string } | null, v: number) => {
      if (loc) uniformValues.set(loc.name, [v])
    }),
    uniform2f: vi.fn((loc: { name: string } | null, a: number, b: number) => {
      if (loc) uniformValues.set(loc.name, [a, b])
    }),
    uniform3f: vi.fn((loc: { name: string } | null, a: number, b: number, c: number) => {
      if (loc) uniformValues.set(loc.name, [a, b, c])
    }),
    uniform4f: vi.fn((loc: { name: string } | null, a: number, b: number, c: number, d: number) => {
      if (loc) uniformValues.set(loc.name, [a, b, c, d])
    }),
    drawElements: vi.fn((_prim: number, count: number) => {
      const ch = uniformValues.get('u_maskChannel') ?? [0, 0, 0, 0]
      drawLog.push({
        mode: uniformValues.get('u_mode')?.[0] ?? 0,
        count,
        maskChannel: [ch[0] ?? 0, ch[1] ?? 0, ch[2] ?? 0, ch[3] ?? 0],
        invertMask: uniformValues.get('u_invertMask')?.[0] ?? 0,
        colorMask: [...currentColorMask],
        framebufferBound: currentFbo !== null,
        cullEnabled,
        vertices: lastArrayBuffer,
      })
    }),
    drawArrays: vi.fn(),
    getExtension: vi.fn(() => null),
  }

  if (isGl2) {
    gl.createVertexArray = vi.fn(() => ({}))
    gl.bindVertexArray = vi.fn()
    gl.deleteVertexArray = vi.fn()
  }

  return {
    gl,
    drawLog,
    getFrontFace: () => currentFrontFace,
    getFboClearCount: () => fboClearCount,
    resetFboClearCount: () => {
      fboClearCount = 0
    },
  }
}

function createMockCanvas(gl: Record<string, unknown>, contextType: 'webgl2' | 'webgl') {
  const listeners = new Map<string, ((e: Event) => void)[]>()
  return {
    width: 512,
    height: 512,
    clientWidth: 512,
    clientHeight: 512,
    getContext: vi.fn((kind: string) => (kind === contextType ? gl : null)),
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 512, height: 512 }),
    addEventListener: vi.fn((name: string, fn: (e: Event) => void) => {
      const list = listeners.get(name) ?? []
      list.push(fn)
      listeners.set(name, list)
    }),
    removeEventListener: vi.fn(),
    dispatch(name: string) {
      for (const fn of listeners.get(name) ?? []) {
        fn({ preventDefault: vi.fn() } as unknown as Event)
      }
    },
  } as unknown as HTMLCanvasElement & { dispatch(name: string): void }
}

describe('WebGL2Live2DRenderer', () => {
  const origImage = globalThis.Image
  const origFetch = globalThis.fetch
  const origCreateImageBitmap = (globalThis as Record<string, unknown>).createImageBitmap

  afterEach(() => {
    globalThis.Image = origImage
    globalThis.fetch = origFetch
    ;(globalThis as Record<string, unknown>).createImageBitmap = origCreateImageBitmap
    vi.restoreAllMocks()
  })

  function stubImageLoader(): void {
    ;(globalThis as Record<string, unknown>).createImageBitmap = undefined
    class FakeImage {
      crossOrigin = ''
      naturalWidth = 512
      naturalHeight = 512
      width = 512
      height = 512
      onload: (() => void) | null = null
      onerror: (() => void) | null = null
      set src(_v: string) {
        queueMicrotask(() => this.onload?.())
      }
    }
    globalThis.Image = FakeImage as unknown as typeof Image
  }

  it('renders batched meshes, 4-channel RGBA Mask Atlas, inverted masks, culling, and dynamic drawOrder', async () => {
    stubImageLoader()
    const { gl, drawLog, getFrontFace, getFboClearCount } = createMockGl(true)
    const canvas = createMockCanvas(gl, 'webgl2')
    const renderer = new WebGL2Live2DRenderer({ dpr: 1 })
    renderer.attach(canvas)
    expect(renderer.isContextReady()).toBe(true)

    expect(getFrontFace()).toBe(0x0900)

    const model = new Live2DModel(createSampleModel())
    model.update()
    await renderer.loadModel(model, '/assets/')

    const frame = {
      model,
      lighting: {
        ambientTint: [1, 1, 1] as const,
        brightness: 1,
        saturation: 1,
        rimColor: [1, 1, 1] as const,
        rimStrength: 0,
      },
      masterAlpha: 1,
      time: 0.1,
      view: DEFAULT_VIEW_TRANSFORM,
    }

    renderer.render(frame, 0.016)

    const primaryDraws = drawLog.filter(d => d.mode === 0 && d.cullEnabled)
    expect(primaryDraws).toHaveLength(1)
    expect(primaryDraws[0]!.vertices[10]).toBeCloseTo(0.9, 4)
    expect(primaryDraws[0]!.vertices[12]).toBeCloseTo(0.05, 4)

    expect(getFboClearCount()).toBe(1)
    expect(renderer.getLastFrameStats().maskPasses).toBe(1)

    const fboMaskDraws = drawLog.filter(d => d.mode === 2 && d.framebufferBound)
    expect(fboMaskDraws).toHaveLength(2)
    expect(fboMaskDraws[0]!.colorMask).toEqual([true, false, false, false])
    expect(fboMaskDraws[1]!.colorMask).toEqual([false, true, false, false])

    const normalMaskDraws = drawLog.filter(
      d => d.mode === 0 && !d.framebufferBound && d.maskChannel[0] === 1 && d.invertMask === 0,
    )
    expect(normalMaskDraws.length).toBeGreaterThanOrEqual(1)

    const invertedMaskDraws = drawLog.filter(
      d => d.mode === 0 && !d.framebufferBound && d.maskChannel[1] === 1 && d.invertMask === 1,
    )
    expect(invertedMaskDraws.length).toBeGreaterThanOrEqual(1)

    const primaryOrderBefore = drawLog.findIndex(d => d.mode === 0 && d.cullEnabled)
    const clippedOrderBefore = drawLog.findIndex(
      d => d.mode === 0 && d.maskChannel[0] === 1 && d.invertMask === 0,
    )
    expect(primaryOrderBefore).toBeLessThan(clippedOrderBefore)

    drawLog.length = 0
    model.params.setById('ParamLayerSwap', 1, 1)
    model.update()
    renderer.render(frame, 0.016)

    const primaryOrderAfter = drawLog.findIndex(d => d.mode === 0 && d.cullEnabled)
    const clippedOrderAfter = drawLog.findIndex(
      d => d.mode === 0 && d.maskChannel[0] === 1 && d.invertMask === 0,
    )
    expect(primaryOrderAfter).toBeGreaterThan(clippedOrderAfter)

    renderer.dispose()
  })

  it('gives every batch fresh buffer storage instead of overwriting buffers an earlier draw still reads', async () => {
    stubImageLoader()
    const { gl, drawLog } = createMockGl(true)
    const canvas = createMockCanvas(gl, 'webgl2')
    const renderer = new WebGL2Live2DRenderer({ dpr: 1 })
    renderer.attach(canvas)
    const model = new Live2DModel(createSampleModel())
    model.update()
    await renderer.loadModel(model, '/assets/')
    const bufferData = gl.bufferData as ReturnType<typeof vi.fn>
    const bufferSubData = gl.bufferSubData as ReturnType<typeof vi.fn>
    bufferData.mockClear()
    bufferSubData.mockClear()

    renderer.render(
      {
        model,
        lighting: THEME_LIGHTING_PRESETS.light,
        masterAlpha: 1,
        time: 0.1,
        view: DEFAULT_VIEW_TRANSFORM,
      },
      0.016,
    )

    expect(drawLog.length).toBeGreaterThan(1)
    expect(bufferSubData).not.toHaveBeenCalled()
    const vertexUploads = bufferData.mock.calls.filter(([target]) => target === 0x8892)
    const indexUploads = bufferData.mock.calls.filter(([target]) => target === 0x8893)
    expect(vertexUploads).toHaveLength(drawLog.length)
    expect(indexUploads).toHaveLength(drawLog.length)

    renderer.dispose()
  })

  it('packs 4 distinct mask groups into R/G/B/A in 1 FBO pass and collapses a 400-mesh heavy model into <= 12 draw calls', async () => {
    stubImageLoader()
    const { gl, drawLog, getFboClearCount } = createMockGl(true)
    const canvas = createMockCanvas(gl, 'webgl2')
    const renderer = new WebGL2Live2DRenderer({ dpr: 1 })
    renderer.attach(canvas)

    const meshes: ArtMeshSpec[] = []
    for (let m = 0; m < 4; m++) {
      meshes.push({
        id: `Mask_${m}`,
        textureIndex: 0,
        bounds: { x: 40 + m * 100, y: 40, w: 80, h: 80 },
        atlasRect: { x: 0, y: 0, w: 64, h: 64 },
        meshCols: 2,
        meshRows: 2,
        opacity: 0,
        drawOrder: m,
      })
    }

    for (let i = 0; i < 380; i++) {
      meshes.push({
        id: `BodyMesh_${i}`,
        parentDeformerId: i % 2 === 0 ? 'DefTiltWarp' : 'DefRoot',
        textureIndex: 0,
        bounds: { x: (i % 20) * 24, y: Math.floor(i / 20) * 24, w: 22, h: 22 },
        atlasRect: { x: (i % 8) * 64, y: Math.floor((i % 64) / 8) * 64, w: 60, h: 60 },
        meshCols: 4,
        meshRows: 4,
        opacity: 0.6 + (i % 5) * 0.08,
        multiplyColor: [1, 0.9 + (i % 10) * 0.01, 0.95, 1],
        screenColor: [0.02 * (i % 4), 0, 0, 1],
        drawOrder: 100 + i,
      })
    }

    for (let m = 0; m < 4; m++) {
      for (let k = 0; k < 4; k++) {
        meshes.push({
          id: `MaskedMesh_${m}_${k}`,
          textureIndex: 0,
          bounds: { x: 40 + m * 100, y: 40, w: 80, h: 80 },
          atlasRect: { x: 0, y: 0, w: 64, h: 64 },
          meshCols: 4,
          meshRows: 4,
          maskIds: [`Mask_${m}`],
          drawOrder: 600 + m * 10 + k,
        })
      }
    }

    const base = createSampleModel()
    const heavySpec: Live2DModelSpec = {
      ...base,
      id: 'heavy-400',
      meshes,
      hitAreas: [],
    }
    expect(heavySpec.meshes.length).toBe(400)

    const model = new Live2DModel(heavySpec)
    await renderer.loadModel(model)

    const frame = {
      model,
      lighting: {
        ambientTint: [1, 1, 1] as const,
        brightness: 1,
        saturation: 1,
        rimColor: [1, 1, 1] as const,
        rimStrength: 0.12,
      },
      masterAlpha: 1,
      time: 0.1,
      view: DEFAULT_VIEW_TRANSFORM,
    }

    const t0 = performance.now()
    for (let f = 0; f < 5; f++) {
      model.params.setById('ParamTiltX', -20 + f * 10, 1)
      model.update()
      renderer.render(frame, 0.016)
    }
    const avgMs = (performance.now() - t0) / 5

    const stats = renderer.getLastFrameStats()
    expect(stats.maskPasses).toBe(1)
    expect(stats.drawCalls).toBeLessThanOrEqual(10)
    expect(stats.triangles).toBeGreaterThanOrEqual(12000)
    expect(getFboClearCount()).toBe(5)
    expect(avgMs).toBeLessThan(80)

    const lastFrameChannels = drawLog
      .slice(-stats.drawCalls)
      .filter(d => d.mode === 0 && d.maskChannel.some(v => v > 0.5))
      .map(d => d.maskChannel)
    expect(lastFrameChannels).toEqual([
      [1, 0, 0, 0],
      [0, 1, 0, 0],
      [0, 0, 1, 0],
      [0, 0, 0, 1],
    ])

    renderer.dispose()
  })

  it('falls back cleanly to WebGL1 context and handles context loss/restore', async () => {
    stubImageLoader()
    const { gl } = createMockGl(false)
    const canvas = createMockCanvas(gl, 'webgl')
    const onLost = vi.fn()
    const onRestored = vi.fn()
    const renderer = new WebGL2Live2DRenderer(
      { dpr: 1 },
      { onContextLost: onLost, onContextRestored: onRestored },
    )
    renderer.attach(canvas)
    expect(renderer.isContextReady()).toBe(true)

    const model = new Live2DModel(createSampleModel())
    model.update()
    await renderer.loadModel(model)

    canvas.dispatch('webglcontextlost')
    expect(onLost).toHaveBeenCalledTimes(1)
    expect(renderer.isContextReady()).toBe(false)

    canvas.dispatch('webglcontextrestored')
    expect(onRestored).toHaveBeenCalledTimes(1)
    expect(renderer.isContextReady()).toBe(true)
    renderer.dispose()
  })
})

describe('Pure HitTester & AtlasLoader utilities', () => {
  it('resolves texture URLs and cache keys', () => {
    expect(resolveTextureUrl('atlas_0.png', '/models/puppet/model.json')).toBe(
      '/models/puppet/atlas_0.png',
    )
    expect(resolveTextureUrl('./tex/a.png', '/models/puppet')).toBe('/models/puppet/tex/a.png')
    expect(resolveTextureUrl('https://cdn.example/a.png', '/models')).toBe(
      'https://cdn.example/a.png',
    )
    expect(getModelCacheKey(createSampleModel())).toBe('test-puppet::hash-test-puppet-v1')
  })

  it('hits invisible HitArea polygons, respects multi-mask & inverted-mask clipping, and honors CPU alpha masks', () => {
    const model = new Live2DModel(createSampleModel())
    model.update()

    const proj = clientToCanvas(
      256,
      130,
      { left: 0, top: 0, width: 512, height: 512 },
      512,
      512,
      DEFAULT_VIEW_TRANSFORM,
    )
    expect(proj.inside).toBe(true)
    expect(proj.canvasX).toBeCloseTo(256, 3)
    expect(proj.canvasY).toBeCloseTo(130, 3)

    const topHit = hitTestModel(256, 130, model, [null])
    expect(topHit.hit).toBe(true)
    expect(topHit.hitAreaId).toBe('HitAreaTop')
    expect(topHit.hitAreaName).toBe('Top')

    const coreHit = hitTestModel(256, 240, model, [null])
    expect(coreHit.hit).toBe(true)
    expect(coreHit.hitAreaId).toBe('HitAreaCore')

    const noHitSpec = { ...createSampleModel(), hitAreas: [] }
    const noHitModel = new Live2DModel(noHitSpec)
    noHitModel.update()

    const invHit = hitTestModel(170, 170, noHitModel, [null])
    expect(invHit.hit).toBe(true)
    expect(invHit.meshId).toBe('MeshInverted')

    const maskedHit = hitTestModel(210, 210, noHitModel, [null])
    expect(maskedHit.hit).toBe(true)
    expect(maskedHit.meshId).toBe('MeshClipped')

    const emptyAlpha: AlphaMaskBuffer = { width: 16, height: 16, data: new Uint8Array(16 * 16) }
    const alphaReject = hitTestModel(170, 170, noHitModel, [emptyAlpha])
    expect(alphaReject.hit).toBe(false)
  })
})

describe('Live2DRuntime scheduler', () => {
  it('starts, pauses, resumes, and throttles stepping cleanly', () => {
    const controller = new Live2DController()
    controller.setModel(createSampleModel())

    const rafBox: { cb: FrameRequestCallback | null } = { cb: null }
    let rafId = 1
    const origRaf = globalThis.requestAnimationFrame
    const origCaf = globalThis.cancelAnimationFrame
    globalThis.requestAnimationFrame = ((cb: FrameRequestCallback) => {
      rafBox.cb = cb
      return rafId++
    }) as typeof requestAnimationFrame
    globalThis.cancelAnimationFrame = vi.fn()

    try {
      const { gl } = createMockGl(true)
      const canvas = createMockCanvas(gl, 'webgl2')
      const onFrame = vi.fn()
      const runtime = new Live2DRuntime({
        canvas,
        controller,
        idleFps: 30,
        activeFps: 60,
        pauseWhenHidden: false,
        pauseWhenOffscreen: false,
        respectReducedMotion: false,
        onFrame,
      })
      runtime.start()
      expect(runtime.isRunning()).toBe(true)

      rafBox.cb?.(0)
      rafBox.cb?.(16.7)
      rafBox.cb?.(50.1)
      expect(onFrame).toHaveBeenCalled()

      runtime.pause()
      const callsBefore = onFrame.mock.calls.length
      rafBox.cb?.(100)
      expect(onFrame.mock.calls.length).toBe(callsBefore)

      runtime.resume()
      rafBox.cb?.(150)
      expect(onFrame.mock.calls.length).toBeGreaterThan(callsBefore)

      runtime.dispose()
      expect(runtime.isRunning()).toBe(false)
    } finally {
      globalThis.requestAnimationFrame = origRaf
      globalThis.cancelAnimationFrame = origCaf
    }
  })

  it('redraws the last frame in place as soon as the canvas is resized', () => {
    const controller = new Live2DController()
    controller.setModel(createSampleModel())
    const observers: ResizeObserverCallback[] = []
    const origObserver = globalThis.ResizeObserver
    globalThis.ResizeObserver = class {
      constructor(cb: ResizeObserverCallback) {
        observers.push(cb)
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver

    try {
      const { gl } = createMockGl(true)
      const canvas = createMockCanvas(gl, 'webgl2')
      const runtime = new Live2DRuntime({
        canvas,
        controller,
        pauseWhenHidden: false,
        pauseWhenOffscreen: false,
        respectReducedMotion: false,
      })
      const resize = () =>
        observers[0]!(
          [{ contentRect: { width: 300, height: 400 } } as ResizeObserverEntry],
          {} as ResizeObserver,
        )
      const render = vi.spyOn(runtime.renderer, 'render')

      resize()
      expect(render).not.toHaveBeenCalled()

      const state = runtime.stepOnce(1 / 60)
      const time = state.time
      render.mockClear()
      resize()
      expect(render).toHaveBeenCalledTimes(1)
      expect(render).toHaveBeenCalledWith(state, 0)
      expect(state.time).toBe(time)
      expect(canvas.width).toBe(300)
      expect(canvas.height).toBe(400)

      runtime.dispose()
    } finally {
      globalThis.ResizeObserver = origObserver
    }
  })
})
