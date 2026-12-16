import { ExpressionManager } from '../animation/expression.js'
import { LipSyncDriver } from '../animation/lipSync.js'
import { parseExp3, parseMotion3 } from '../animation/motion3.js'
import { MotionQueueManager } from '../animation/motionQueue.js'
import { BreathEffect } from '../effect/breath.js'
import { EyeBlinkEffect, type EyeBlinkOptions } from '../effect/eyeBlink.js'
import { LookAtEffect, type LookAtOptions } from '../effect/lookAt.js'
import { PoseController } from '../effect/pose.js'
import { clamp, expDecay } from '../math/filters.js'
import { Live2DModel } from '../model/live2dModel.js'
import { Physics3Engine } from '../physics/physics3.js'
import { DEFAULT_VIEW_TRANSFORM, THEME_LIGHTING_PRESETS } from '../schema/defaults.js'
import {
  MOTION_PRIORITY,
  type AudioLipSyncSample,
  type CubismExp3Json,
  type CubismMotion3Json,
  type ExpressionSpec,
  type HitTestResult,
  type ILive2DController,
  type ILive2DRenderer,
  type LightingPreset,
  type Live2DModelSpec,
  type ModelLoadOptions,
  type MotionClip,
  type MotionSide,
  type ParticleBurstSpec,
  type Physics3ColliderSpec,
  type PhysicsConfig,
  type PhysicsExternalForce,
  type PlayMotionOptions,
  type RenderFrameState,
  type RenderViewTransform,
  type SpeakSession,
  type SpeakTextOptions,
  type ThemeLightingConfig,
  type VowelId,
} from '../schema/types.js'

const EMPTY_HIT: HitTestResult = {
  hit: false,
  hitAreaId: null,
  hitAreaName: null,
  meshId: null,
  canvasX: 0,
  canvasY: 0,
}

export interface Live2DControllerOptions {
  readonly renderer?: ILive2DRenderer | null
  readonly physics?: Partial<PhysicsConfig>
  readonly eyeBlink?: EyeBlinkOptions
  readonly lookAt?: LookAtOptions
  readonly lighting?: LightingPreset | Partial<ThemeLightingConfig>
  readonly view?: Partial<RenderViewTransform>
}

interface MutableLighting {
  ambientTint: [number, number, number]
  brightness: number
  saturation: number
  rimColor: [number, number, number]
  rimStrength: number
}

function cloneLighting(src: ThemeLightingConfig): MutableLighting {
  return {
    ambientTint: [src.ambientTint[0], src.ambientTint[1], src.ambientTint[2]],
    brightness: src.brightness,
    saturation: src.saturation,
    rimColor: [src.rimColor[0], src.rimColor[1], src.rimColor[2]],
    rimStrength: src.rimStrength,
  }
}

function resolveLighting(
  input: LightingPreset | Partial<ThemeLightingConfig>,
  base: ThemeLightingConfig,
): ThemeLightingConfig {
  if (typeof input === 'string') return THEME_LIGHTING_PRESETS[input]
  return {
    ambientTint: input.ambientTint ?? base.ambientTint,
    brightness: input.brightness ?? base.brightness,
    saturation: input.saturation ?? base.saturation,
    rimColor: input.rimColor ?? base.rimColor,
    rimStrength: input.rimStrength ?? base.rimStrength,
  }
}

export class Live2DController implements ILive2DController {
  readonly motions: MotionQueueManager
  readonly expressions: ExpressionManager
  readonly eyeBlink: EyeBlinkEffect
  readonly breath: BreathEffect
  readonly lookAt: LookAtEffect
  readonly lipSync: LipSyncDriver
  readonly physics: Physics3Engine
  readonly pose: PoseController

  private model: Live2DModel | null = null
  private renderer: ILive2DRenderer | null = null
  private loadSeq = 0
  private disposed = false

  private readonly paramOverrides = new Map<string, number>()
  private curLighting: MutableLighting
  private targetLighting: ThemeLightingConfig
  private view: RenderViewTransform

  private masterAlpha = 1
  private fadeFrom = 1
  private fadeTarget = 1
  private fadeElapsed = 0
  private fadeDuration = 0
  private elapsed = 0

  private readonly frameState: {
    model: Live2DModel | null
    lighting: ThemeLightingConfig
    masterAlpha: number
    time: number
    view: RenderViewTransform
  }

  constructor(options?: Live2DControllerOptions) {
    this.motions = new MotionQueueManager()
    this.expressions = new ExpressionManager()
    this.eyeBlink = new EyeBlinkEffect(options?.eyeBlink)
    this.breath = new BreathEffect()
    this.lookAt = new LookAtEffect(options?.lookAt)
    this.lipSync = new LipSyncDriver()
    this.physics = new Physics3Engine(options?.physics)
    this.pose = new PoseController()

    const initialLight = resolveLighting(options?.lighting ?? 'light', THEME_LIGHTING_PRESETS.light)
    this.curLighting = cloneLighting(initialLight)
    this.targetLighting = initialLight
    this.view = { ...DEFAULT_VIEW_TRANSFORM, ...options?.view }

    this.frameState = {
      model: null,
      lighting: this.curLighting,
      masterAlpha: this.masterAlpha,
      time: 0,
      view: this.view,
    }

    if (options?.renderer) {
      this.attachRenderer(options.renderer)
    }
  }

  attachRenderer(renderer: ILive2DRenderer | null): void {
    this.renderer = renderer
    if (renderer) renderer.setLighting(this.curLighting)
  }

  getRenderer(): ILive2DRenderer | null {
    return this.renderer
  }

  getModel(): Live2DModel | null {
    return this.model
  }

  getModelSpec(): Live2DModelSpec | null {
    return this.model?.spec ?? null
  }

  setModel(spec: Live2DModelSpec): void {
    const model = new Live2DModel(spec)
    this.model = model
    this.frameState.model = model

    this.motions.stopAll()
    this.motions.setSymmetry(spec.symmetry)
    this.expressions.clear()
    this.paramOverrides.clear()
    this.lipSync.stop()
    this.eyeBlink.reset()
    this.breath.setChannels(spec.breath)
    this.lookAt.setBinding(spec.lookAt)
    this.pose.configure(spec.pose, model)
    this.physics.configure(spec.physics, model)

    for (const ref of spec.expressions ?? []) {
      if (ref.spec) this.expressions.register(ref.spec)
    }

    model.saveParameters()
    model.update()
  }

  async loadModel(
    spec: Live2DModelSpec,
    baseUrl?: string,
    options?: ModelLoadOptions,
  ): Promise<void> {
    const hadModel = this.model !== null
    const seq = ++this.loadSeq
    const nextModel = new Live2DModel(spec)

    if (this.renderer) {
      await this.renderer.loadModel(nextModel, baseUrl)
      if (this.disposed || seq !== this.loadSeq) return
    }

    this.model = nextModel
    this.frameState.model = nextModel
    this.motions.stopAll()
    this.motions.setSymmetry(spec.symmetry)
    this.expressions.clear()
    this.paramOverrides.clear()
    this.lipSync.stop()
    this.eyeBlink.reset()
    this.breath.setChannels(spec.breath)
    this.lookAt.setBinding(spec.lookAt)
    this.pose.configure(spec.pose, nextModel)
    this.physics.configure(spec.physics, nextModel)

    for (const ref of spec.expressions ?? []) {
      if (ref.spec) this.expressions.register(ref.spec)
    }

    if (options?.expressionId) {
      this.expressions.setExpression(options.expressionId, 0)
    }
    if (options?.idleMotionId) {
      this.motions.start(options.idleMotionId, { priority: MOTION_PRIORITY.IDLE, loop: true })
    }

    const fadeDur = options?.crossfadeDuration ?? (hadModel ? 0.24 : 0.18)
    if (fadeDur > 0) {
      this.fadeFrom = hadModel ? 0.15 : 0
      this.fadeTarget = 1
      this.fadeElapsed = 0
      this.fadeDuration = fadeDur
      this.masterAlpha = this.fadeFrom
    } else {
      this.masterAlpha = 1
      this.fadeDuration = 0
    }
    this.frameState.masterAlpha = this.masterAlpha
    nextModel.saveParameters()
    nextModel.update()
  }

  setParam(id: string, value: number, weight = 1): void {
    this.model?.params.setById(id, value, weight)
  }

  addParam(id: string, delta: number, weight = 1): void {
    this.model?.params.addById(id, delta, weight)
  }

  getParam(id: string): number {
    return this.model?.params.getById(id) ?? 0
  }

  setParamOverride(id: string, value: number | null): void {
    if (value === null) {
      this.paramOverrides.delete(id)
    } else if (Number.isFinite(value)) {
      this.paramOverrides.set(id, value)
    }
  }

  setPartOpacity(partId: string, opacity: number): void {
    this.model?.parts.setPersistentById(partId, opacity)
  }

  getPartOpacity(partId: string): number {
    return this.model?.parts.getById(partId) ?? 1
  }

  registerExpression(spec: ExpressionSpec): void {
    this.expressions.register(spec)
  }

  registerExp3(id: string, json: CubismExp3Json): ExpressionSpec {
    const spec = parseExp3(json, id)
    this.expressions.register(spec)
    return spec
  }

  setExpression(id: string, fadeInSec?: number): boolean {
    return this.expressions.setExpression(id, fadeInSec)
  }

  clearExpression(fadeOutSec?: number): void {
    this.expressions.clearExpression(fadeOutSec)
  }

  getExpression(): string | null {
    return this.expressions.getCurrentId()
  }

  setPose(partId: string): boolean {
    return this.pose.setPose(partId)
  }

  registerMotion(clip: MotionClip): void {
    this.motions.register(clip)
  }

  registerMotion3(
    id: string,
    json: CubismMotion3Json,
    options?: {
      group?: string
      loop?: boolean
      fadeIn?: number
      fadeOut?: number
      mirrorable?: boolean
      defaultSide?: MotionSide
    },
  ): MotionClip {
    const clip = parseMotion3(json, id, options)
    this.motions.register(clip)
    return clip
  }

  getMotion(id: string): MotionClip | undefined {
    return this.motions.get(id)
  }

  clearMotions(): void {
    this.motions.clear()
  }

  playMotion(idOrClip: string | MotionClip, options?: PlayMotionOptions): boolean {
    return this.motions.start(idOrClip, options)
  }

  playGroup(group: string, options?: PlayMotionOptions): boolean {
    return this.motions.startGroup(group, options)
  }

  stopMotions(): void {
    this.motions.stopAll()
  }

  setLookTarget(x: number, y: number): void {
    this.lookAt.setTarget(x, y)
  }

  clearLookTarget(): void {
    this.lookAt.clearTarget()
  }

  setGazeEnabled(enabled: boolean): void {
    this.lookAt.setEnabled(enabled)
  }

  speakText(text: string, options?: SpeakTextOptions): SpeakSession {
    return this.lipSync.speakText(text, options)
  }

  stopSpeaking(): void {
    this.lipSync.stop()
  }

  setAudioLevel(level: number, vowelHint?: VowelId): void {
    this.lipSync.setAudioLevel(level, vowelHint)
  }

  attachAnalyser(analyser: AnalyserNode): void {
    this.lipSync.attachAnalyser(analyser)
  }

  attachAudioElement(element: HTMLMediaElement, audioContext?: AudioContext): AnalyserNode | null {
    return this.lipSync.attachAudioElement(element, audioContext)
  }

  attachMediaStream(stream: MediaStream, audioContext?: AudioContext): AnalyserNode | null {
    return this.lipSync.attachMediaStream(stream, audioContext)
  }

  feedAudioPcm(pcm: Float32Array, sampleRate?: number): AudioLipSyncSample {
    return this.lipSync.feedAudioPcm(pcm, sampleRate)
  }

  detachAudio(): void {
    this.lipSync.detachAudio()
  }

  isSpeaking(): boolean {
    return this.lipSync.isSpeaking()
  }

  injectImpulse(rigId: string, dx: number, dy = 0): void {
    this.physics.injectImpulse(rigId, dx, dy)
  }

  setDragTarget(rigId: string, dx: number, dy = 0): void {
    this.physics.setDragTarget(rigId, dx, dy)
  }

  clearDragTarget(rigId: string): void {
    this.physics.clearDragTarget(rigId)
  }

  setPhysicsConfig(patch: Partial<PhysicsConfig>): void {
    this.physics.setConfig(patch)
  }

  getPhysicsConfig(): Readonly<PhysicsConfig> {
    return this.physics.getConfig()
  }

  setPhysicsColliders(colliders: readonly Physics3ColliderSpec[]): void {
    this.physics.setColliders(colliders)
  }

  getPhysicsColliders(): readonly Physics3ColliderSpec[] {
    return this.physics.getColliders()
  }

  setLighting(lighting: LightingPreset | Partial<ThemeLightingConfig>): void {
    this.targetLighting = resolveLighting(lighting, this.targetLighting)
  }

  getLighting(): Readonly<ThemeLightingConfig> {
    return this.curLighting
  }

  setView(view: Partial<RenderViewTransform>): void {
    this.view = { ...this.view, ...view }
    this.frameState.view = this.view
  }

  emitBurst(spec: ParticleBurstSpec): void {
    this.renderer?.emitBurst(spec)
  }

  hitTest(clientX: number, clientY: number): HitTestResult {
    return this.renderer ? this.renderer.hitTest(clientX, clientY) : EMPTY_HIT
  }

  setReducedMotion(enabled: boolean): void {
    this.breath.setReducedMotion(enabled)
  }

  isActive(): boolean {
    if (this.fadeDuration > 0 && this.fadeElapsed < this.fadeDuration) return true
    if (this.motions.getCurrentPriority() >= MOTION_PRIORITY.NORMAL) return true
    if (this.expressions.isTransitioning()) return true
    if (this.pose.isTransitioning()) return true
    if (this.lipSync.isSpeaking()) return true
    if (this.lookAt.isActive()) return true
    if (this.physics.isActive()) return true
    if (this.renderer?.hasActiveParticles()) return true
    return false
  }

  getFrameState(): RenderFrameState {
    return this.frameState
  }

  step(dtRaw: number, externalForce?: PhysicsExternalForce): RenderFrameState {
    const dt = clamp(dtRaw, 0.001, 0.05)
    this.elapsed += dt

    const model = this.model
    if (model) {
      model.loadParameters()

      if (this.motions.isFinished(0)) {
        this.motions.startGroup('Idle', { priority: MOTION_PRIORITY.IDLE, layer: 0 })
      }
      const motionRes = this.motions.update(model, dt, () => model.saveParameters())

      this.eyeBlink.update(model, dt, motionRes.updatedEyeBlink)

      this.expressions.update(model, dt)

      const lookWeight = 1 - 0.68 * this.motions.getActionWeight()
      this.lookAt.update(model, dt, lookWeight)

      this.pose.update(model, dt, motionRes.partOpacityTriggers)

      this.breath.update(model, dt)

      this.physics.update(model, dt, externalForce)

      this.lipSync.update(model, dt)

      for (const [pid, val] of this.paramOverrides.entries()) {
        model.params.setById(pid, val, 1)
      }
      model.update()
    }

    const ltRate = 9
    this.curLighting.ambientTint[0] = expDecay(
      this.curLighting.ambientTint[0],
      this.targetLighting.ambientTint[0],
      ltRate,
      dt,
    )
    this.curLighting.ambientTint[1] = expDecay(
      this.curLighting.ambientTint[1],
      this.targetLighting.ambientTint[1],
      ltRate,
      dt,
    )
    this.curLighting.ambientTint[2] = expDecay(
      this.curLighting.ambientTint[2],
      this.targetLighting.ambientTint[2],
      ltRate,
      dt,
    )
    this.curLighting.brightness = expDecay(
      this.curLighting.brightness,
      this.targetLighting.brightness,
      ltRate,
      dt,
    )
    this.curLighting.saturation = expDecay(
      this.curLighting.saturation,
      this.targetLighting.saturation,
      ltRate,
      dt,
    )
    this.curLighting.rimColor[0] = expDecay(
      this.curLighting.rimColor[0],
      this.targetLighting.rimColor[0],
      ltRate,
      dt,
    )
    this.curLighting.rimColor[1] = expDecay(
      this.curLighting.rimColor[1],
      this.targetLighting.rimColor[1],
      ltRate,
      dt,
    )
    this.curLighting.rimColor[2] = expDecay(
      this.curLighting.rimColor[2],
      this.targetLighting.rimColor[2],
      ltRate,
      dt,
    )
    this.curLighting.rimStrength = expDecay(
      this.curLighting.rimStrength,
      this.targetLighting.rimStrength,
      ltRate,
      dt,
    )

    if (this.fadeDuration > 0 && this.fadeElapsed < this.fadeDuration) {
      this.fadeElapsed = Math.min(this.fadeDuration, this.fadeElapsed + dt)
      const u = this.fadeElapsed / this.fadeDuration
      const smooth = u * u * (3 - 2 * u)
      this.masterAlpha = this.fadeFrom + (this.fadeTarget - this.fadeFrom) * smooth
    } else {
      this.masterAlpha = this.fadeTarget
    }

    this.frameState.masterAlpha = this.masterAlpha
    this.frameState.time = this.elapsed
    this.frameState.view = this.view
    return this.frameState
  }

  tick(dt: number, externalForce?: PhysicsExternalForce): RenderFrameState {
    const state = this.step(dt, externalForce)
    if (this.renderer && this.renderer.isContextReady()) {
      this.renderer.render(state, dt)
    }
    return state
  }

  reset(): void {
    this.motions.stopAll()
    this.expressions.reset()
    this.eyeBlink.reset()
    this.breath.reset()
    this.lookAt.reset()
    this.lipSync.reset()
    this.physics.reset()
    this.paramOverrides.clear()
    this.elapsed = 0
    this.masterAlpha = 1
    this.fadeDuration = 0
    if (this.model) {
      this.model.reset()
      this.pose.reset(this.model)
      this.physics.stabilize(this.model)
    }
  }

  dispose(): void {
    this.disposed = true
    this.loadSeq++
    this.lipSync.detachAudio()
    this.lipSync.stop()
    this.motions.stopAll()
    this.renderer?.dispose()
    this.renderer = null
    this.model = null
    this.frameState.model = null
  }
}
