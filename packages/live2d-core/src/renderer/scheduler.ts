import { Live2DController } from '../controller/controller.js'
import type {
  ILive2DController,
  ILive2DRenderer,
  Live2DModelSpec,
  Live2DRuntimeOptions,
  ModelLoadOptions,
  RenderFrameState,
} from '../schema/types.js'
import { WebGL2Live2DRenderer } from './webglRenderer.js'

const IDLE_HOLD_SEC = 1.0
const IDLE_RAMP_SEC = 0.6
const REDUCED_MOTION_FPS = 15
const MAX_DT_SEC = 0.05
const FRAME_EPSILON_MS = 1.2

export class Live2DRuntime {
  public readonly canvas: HTMLCanvasElement
  public readonly controller: ILive2DController
  public readonly renderer: ILive2DRenderer

  private readonly ownsController: boolean
  private readonly activeFps: number
  private readonly idleFps: number
  private maxFps: number
  private readonly respectReducedMotion: boolean
  private readonly pauseWhenHidden: boolean
  private readonly pauseWhenOffscreen: boolean
  private readonly onContextLostCb?: () => void
  private readonly onContextRestoredCb?: () => void
  private readonly onFrameCb?: (state: RenderFrameState, dt: number) => void

  private running = false
  private externalPaused = false
  private tabHidden = false
  private offscreen = false
  private contextLost = false
  private reducedMotion = false
  private disposed = false

  private rafId: number | null = null
  private lastTickMs = 0
  private lastRenderMs = 0
  private calmIdleSec = IDLE_HOLD_SEC + IDLE_RAMP_SEC
  private activityBoostSec = 0
  private lastState: RenderFrameState | null = null

  private intersectionObserver: IntersectionObserver | null = null
  private resizeObserver: ResizeObserver | null = null
  private motionMediaQuery: MediaQueryList | null = null

  private readonly handleVisibility = (): void => {
    if (this.disposed || typeof document === 'undefined') return
    this.tabHidden = document.hidden
    this.syncLoopState()
  }

  private readonly handleMotionChange = (e: MediaQueryListEvent): void => {
    if (this.disposed) return
    this.applyReducedMotion(e.matches)
  }

  private readonly handleContextLost = (e: Event): void => {
    e.preventDefault()
    if (this.disposed) return
    this.contextLost = true
    this.cancelRaf()
    this.onContextLostCb?.()
  }

  private readonly handleContextRestored = (): void => {
    if (this.disposed) return
    this.contextLost = false
    this.onContextRestoredCb?.()
    this.syncLoopState()
  }

  private readonly tickRaf = (nowMs: number): void => {
    this.rafId = null
    if (!this.shouldSchedule()) return

    if (this.lastTickMs <= 0) {
      this.lastTickMs = nowMs
      this.lastRenderMs = nowMs
      this.executeFrame(1 / Math.max(1, this.getTargetFps()))
      this.scheduleNext()
      return
    }

    const wallDt = Math.max(0, (nowMs - this.lastTickMs) / 1000)
    this.lastTickMs = nowMs
    this.updateActivityState(wallDt)

    const targetFps = this.getTargetFps()
    if (targetFps <= 0) return

    const minIntervalMs = 1000 / targetFps
    const elapsedSinceRender = nowMs - this.lastRenderMs
    if (elapsedSinceRender + FRAME_EPSILON_MS >= minIntervalMs) {
      const renderDt = Math.min(MAX_DT_SEC, Math.max(0.001, elapsedSinceRender / 1000))
      this.lastRenderMs = nowMs
      this.executeFrame(renderDt)
    }

    this.scheduleNext()
  }

  constructor(options: Live2DRuntimeOptions) {
    this.canvas = options.canvas
    this.ownsController = !options.controller
    this.controller = options.controller ?? new Live2DController()
    this.renderer = options.renderer ?? new WebGL2Live2DRenderer()

    this.activeFps = Math.max(1, options.activeFps ?? 60)
    this.idleFps = Math.max(1, Math.min(this.activeFps, options.idleFps ?? 30))
    this.maxFps = Math.max(1, options.maxFps ?? this.activeFps)
    this.respectReducedMotion = options.respectReducedMotion ?? true
    this.pauseWhenHidden = options.pauseWhenHidden ?? true
    this.pauseWhenOffscreen = options.pauseWhenOffscreen ?? true
    this.onContextLostCb = options.onContextLost
    this.onContextRestoredCb = options.onContextRestored
    this.onFrameCb = options.onFrame

    this.renderer.attach(this.canvas)
    this.controller.attachRenderer(this.renderer)

    this.canvas.addEventListener('webglcontextlost', this.handleContextLost)
    this.canvas.addEventListener('webglcontextrestored', this.handleContextRestored)

    if (this.pauseWhenHidden && typeof document !== 'undefined') {
      this.tabHidden = Boolean(document.hidden)
      document.addEventListener('visibilitychange', this.handleVisibility)
    }

    if (this.pauseWhenOffscreen && typeof IntersectionObserver !== 'undefined') {
      this.intersectionObserver = new IntersectionObserver(
        entries => {
          if (this.disposed) return
          const entry = entries[entries.length - 1]
          if (!entry) return
          this.offscreen = !entry.isIntersecting && entry.intersectionRatio <= 0
          this.syncLoopState()
        },
        { threshold: 0 },
      )
      this.intersectionObserver.observe(this.canvas)
    }

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(entries => {
        if (this.disposed) return
        const entry = entries[entries.length - 1]
        if (!entry) return
        const { width, height } = entry.contentRect
        if (width <= 0 || height <= 0) return
        this.renderer.resize(width, height)
        if (this.lastState && this.renderer.isContextReady())
          this.renderer.render(this.lastState, 0)
      })
      this.resizeObserver.observe(this.canvas)
    }

    if (
      this.respectReducedMotion &&
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function'
    ) {
      const mql = window.matchMedia('(prefers-reduced-motion: reduce)')
      this.motionMediaQuery = mql
      this.applyReducedMotion(Boolean(mql.matches))
      if (typeof mql.addEventListener === 'function') {
        mql.addEventListener('change', this.handleMotionChange)
      }
    }
  }

  private applyReducedMotion(enabled: boolean): void {
    this.reducedMotion = enabled
    this.controller.setReducedMotion(enabled)
  }

  private updateActivityState(dt: number): void {
    if (this.activityBoostSec > 0) {
      this.activityBoostSec = Math.max(0, this.activityBoostSec - dt)
    }
    const active =
      this.activityBoostSec > 0 || this.controller.isActive() || this.renderer.hasActiveParticles()
    this.calmIdleSec = active ? 0 : Math.min(IDLE_HOLD_SEC + IDLE_RAMP_SEC, this.calmIdleSec + dt)
  }

  private executeFrame(dt: number): void {
    const state = this.controller.tick(dt)
    this.lastState = state
    this.onFrameCb?.(state, dt)
  }

  private shouldSchedule(): boolean {
    if (this.disposed || !this.running) return false
    if (this.externalPaused || this.contextLost) return false
    if (this.pauseWhenHidden && this.tabHidden) return false
    if (this.pauseWhenOffscreen && this.offscreen) return false
    return true
  }

  private scheduleNext(): void {
    if (this.rafId !== null || !this.shouldSchedule()) return
    if (typeof requestAnimationFrame === 'function') {
      this.rafId = requestAnimationFrame(this.tickRaf)
    }
  }

  private cancelRaf(): void {
    if (this.rafId !== null) {
      if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(this.rafId)
      this.rafId = null
    }
  }

  private syncLoopState(): void {
    if (this.shouldSchedule()) {
      this.lastTickMs = 0
      this.lastRenderMs = 0
      this.scheduleNext()
    } else {
      this.cancelRaf()
    }
  }

  public start(): void {
    if (this.disposed) return
    this.running = true
    this.syncLoopState()
  }

  public stop(): void {
    this.running = false
    this.cancelRaf()
  }

  public pause(): void {
    this.externalPaused = true
    this.cancelRaf()
  }

  public resume(): void {
    if (this.disposed) return
    this.externalPaused = false
    this.syncLoopState()
  }

  public isPaused(): boolean {
    return (
      this.disposed ||
      !this.running ||
      this.externalPaused ||
      this.contextLost ||
      (this.pauseWhenHidden && this.tabHidden) ||
      (this.pauseWhenOffscreen && this.offscreen)
    )
  }

  public isRunning(): boolean {
    return this.running && !this.disposed
  }

  public isReducedMotion(): boolean {
    return this.reducedMotion
  }

  public setMaxFps(fps: number): void {
    this.maxFps = Math.max(1, fps)
  }

  public notifyActivity(durationSec = 1.0): void {
    this.activityBoostSec = Math.max(this.activityBoostSec, Math.max(0, durationSec))
    this.calmIdleSec = 0
  }

  public getTargetFps(): number {
    if (this.isPaused()) return 0
    const cap = this.maxFps
    if (this.respectReducedMotion && this.reducedMotion) {
      return Math.min(REDUCED_MOTION_FPS, this.idleFps, cap)
    }
    const isBusy =
      this.activityBoostSec > 0 || this.controller.isActive() || this.renderer.hasActiveParticles()
    if (isBusy || this.calmIdleSec <= IDLE_HOLD_SEC) {
      return Math.min(this.activeFps, cap)
    }
    const rampT = Math.min(1, (this.calmIdleSec - IDLE_HOLD_SEC) / IDLE_RAMP_SEC)
    const blended = this.activeFps + (this.idleFps - this.activeFps) * rampT
    return Math.min(blended, cap)
  }

  public async loadModel(
    spec: Live2DModelSpec,
    baseUrl?: string,
    options?: ModelLoadOptions,
  ): Promise<void> {
    this.notifyActivity(0.8)
    await this.controller.loadModel(spec, baseUrl, options)
  }

  public stepOnce(dt = 1 / 60): RenderFrameState {
    const clamped = Math.min(MAX_DT_SEC, Math.max(0.001, dt))
    const state = this.controller.tick(clamped)
    this.lastState = state
    this.onFrameCb?.(state, clamped)
    return state
  }

  public dispose(): void {
    if (this.disposed) return
    this.disposed = true
    this.running = false
    this.cancelRaf()

    this.canvas.removeEventListener('webglcontextlost', this.handleContextLost)
    this.canvas.removeEventListener('webglcontextrestored', this.handleContextRestored)
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.handleVisibility)
    }
    this.intersectionObserver?.disconnect()
    this.intersectionObserver = null
    this.resizeObserver?.disconnect()
    this.resizeObserver = null
    if (this.motionMediaQuery && typeof this.motionMediaQuery.removeEventListener === 'function') {
      this.motionMediaQuery.removeEventListener('change', this.handleMotionChange)
    }
    this.motionMediaQuery = null

    if (this.ownsController) {
      this.controller.dispose()
    } else {
      if (this.controller.getRenderer() === this.renderer) {
        this.controller.attachRenderer(null)
      }
      this.renderer.dispose()
    }
  }
}
