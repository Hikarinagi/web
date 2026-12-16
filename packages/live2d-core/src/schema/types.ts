export type PartBlendMode = 'normal' | 'multiply' | 'additive'

export interface Vec2 {
  x: number
  y: number
}

export type Vec2Tuple = readonly [number, number]
export type Vec4Tuple = readonly [number, number, number, number]

export interface Rect2D {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}

export interface TexturePageSpec {
  readonly src: string
  readonly width: number
  readonly height: number
}

export interface ParameterSpec {
  readonly id: string
  readonly min: number
  readonly max: number
  readonly defaultValue: number

  readonly repeat?: boolean
}

export interface PartSpec {
  readonly id: string
  readonly parentId?: string
  readonly opacity?: number
}

export interface ParamAxisSpec {
  readonly paramId: string

  readonly keys: readonly number[]
}

export type RotationKeyform = readonly [number, number, number, number, number]

export interface BlendShapeLayerSpec {
  readonly axes: readonly ParamAxisSpec[]
  readonly keyforms: readonly (readonly number[])[]
}

export interface RotationDeformerSpec {
  readonly kind: 'rotation'
  readonly id: string
  readonly parentId?: string
  readonly origin: Vec2Tuple
  readonly baseAngle?: number
  readonly baseScale?: Vec2Tuple
  readonly reflectX?: boolean
  readonly reflectY?: boolean
  readonly axes?: readonly ParamAxisSpec[]
  readonly keyforms?: readonly RotationKeyform[]
  readonly blendShapes?: readonly BlendShapeLayerSpec[]
}

export interface WarpDeformerSpec {
  readonly kind: 'warp'
  readonly id: string
  readonly parentId?: string

  readonly cols: number

  readonly rows: number

  readonly bounds: Rect2D

  readonly basePoints?: readonly number[]
  readonly axes?: readonly ParamAxisSpec[]

  readonly keyforms?: readonly (readonly number[])[]

  readonly keyformMode?: 'delta' | 'absolute'

  readonly interpolation?: 'bilinear' | 'bezier' | 'bicubic'
  readonly blendShapes?: readonly BlendShapeLayerSpec[]
}

export type DeformerSpec = RotationDeformerSpec | WarpDeformerSpec

export interface MeshSkinningSpec {
  readonly deformerIds: readonly string[]
  readonly weights: readonly (readonly (readonly [number, number])[])[]
}

export interface GlueBindingSpec {
  readonly vertexA: number
  readonly vertexB: number
  readonly weightA: number
  readonly weightB: number
}

export interface GlueSpec {
  readonly id: string
  readonly meshA: string
  readonly meshB: string
  readonly bindings: readonly GlueBindingSpec[]
}

export interface ArtMeshSpec {
  readonly id: string
  readonly partId?: string
  readonly parentDeformerId?: string
  readonly textureIndex: number

  readonly vertices?: readonly number[]

  readonly uvs?: readonly number[]

  readonly indices?: readonly number[]

  readonly bounds?: Rect2D

  readonly atlasRect?: Rect2D
  readonly meshCols?: number
  readonly meshRows?: number
  readonly opacity?: number
  readonly drawOrder?: number
  readonly blendMode?: PartBlendMode
  readonly culling?: boolean

  readonly maskIds?: readonly string[]

  readonly invertMask?: boolean

  readonly multiplyColor?: Vec4Tuple
  readonly multiplyColorAxes?: readonly ParamAxisSpec[]
  readonly multiplyColorKeyforms?: readonly Vec4Tuple[]

  readonly screenColor?: Vec4Tuple
  readonly screenColorAxes?: readonly ParamAxisSpec[]
  readonly screenColorKeyforms?: readonly Vec4Tuple[]

  readonly vertexAxes?: readonly ParamAxisSpec[]
  readonly vertexKeyforms?: readonly (readonly number[])[]
  readonly vertexBlendShapes?: readonly BlendShapeLayerSpec[]

  readonly opacityAxes?: readonly ParamAxisSpec[]
  readonly opacityKeyforms?: readonly number[]

  readonly drawOrderAxes?: readonly ParamAxisSpec[]
  readonly drawOrderKeyforms?: readonly number[]
  readonly skinning?: MeshSkinningSpec
}

export interface HitAreaSpec {
  readonly id: string
  readonly name: string
  readonly meshIds: readonly string[]
}

export interface ParameterGroupSpec {
  readonly target: 'Parameter'
  readonly name: string
  readonly ids: readonly string[]
}

export interface PosePartEntrySpec {
  readonly id: string
  readonly link?: readonly string[]
}

export interface PoseSpec {
  readonly fadeInTime?: number
  readonly groups: readonly (readonly PosePartEntrySpec[])[]
}

export interface CubismPose3Json {
  readonly Type?: string
  readonly FadeInTime?: number
  readonly Groups: readonly (readonly {
    readonly Id: string
    readonly Link?: readonly string[]
  }[])[]
}

export type Physics3AxisType = 'X' | 'Y' | 'Angle'

export interface Physics3NormalizationRange {
  readonly Minimum: number
  readonly Default: number
  readonly Maximum: number
}

export interface Physics3Normalization {
  readonly Position: Physics3NormalizationRange
  readonly Angle: Physics3NormalizationRange
  readonly Reflect?: boolean
}

export interface Physics3InputSpec {
  readonly Source: { readonly Target: string; readonly Id: string }
  readonly Weight: number
  readonly Type: Physics3AxisType
  readonly Reflect?: boolean
}

export interface Physics3OutputSpec {
  readonly Destination: { readonly Target: string; readonly Id: string }
  readonly VertexIndex: number
  readonly Scale: number
  readonly Weight: number
  readonly Type: Physics3AxisType
  readonly Reflect?: boolean
}

export interface Physics3VertexSpec {
  readonly Position: { readonly X: number; readonly Y: number }
  readonly Mobility: number
  readonly Delay: number
  readonly Acceleration: number
  readonly Radius: number
}

export interface Physics3SubRigSpec {
  readonly Id: string
  readonly Input: readonly Physics3InputSpec[]
  readonly Output: readonly Physics3OutputSpec[]
  readonly Vertices: readonly Physics3VertexSpec[]
  readonly Normalization: Physics3Normalization
}

export interface Physics3ColliderSpec {
  readonly id: string
  readonly kind: 'circle' | 'capsule'
  readonly x: number
  readonly y: number
  readonly x2?: number
  readonly y2?: number
  readonly radius: number
  readonly rigIds?: readonly string[]
}

export interface Physics3Json {
  readonly Version?: number
  readonly Meta?: {
    readonly PhysicsSettingCount?: number
    readonly TotalInputCount?: number
    readonly TotalOutputCount?: number
    readonly VertexCount?: number
    readonly Fps?: number
    readonly EffectiveForces?: {
      readonly Gravity?: { readonly X: number; readonly Y: number }
      readonly Wind?: { readonly X: number; readonly Y: number }
    }
  }
  readonly PhysicsSettings: readonly Physics3SubRigSpec[]
  readonly Colliders?: readonly Physics3ColliderSpec[]
}

export interface PhysicsConfig {
  enabled: boolean
  gravityX: number
  gravityY: number
  windX: number
  windY: number
}

export interface PhysicsExternalForce {
  readonly gravityX?: number
  readonly gravityY?: number
  readonly windX?: number
  readonly windY?: number
  readonly impulseX?: number
  readonly impulseY?: number
}

export type ExpressionBlendMode = 'Add' | 'Multiply' | 'Overwrite'

export interface ExpressionParamOp {
  readonly id: string
  readonly value: number
  readonly blend: ExpressionBlendMode
}

export interface ExpressionSpec {
  readonly id: string
  readonly fadeInTime?: number
  readonly fadeOutTime?: number
  readonly parameters: readonly ExpressionParamOp[]
  readonly partOpacities?: Readonly<Record<string, number>>
}

export interface CubismExp3Json {
  readonly Type?: string
  readonly FadeInTime?: number
  readonly FadeOutTime?: number
  readonly Parameters: readonly {
    readonly Id: string
    readonly Value: number
    readonly Blend?: ExpressionBlendMode
  }[]
}

export interface BreathChannelSpec {
  readonly paramId: string
  readonly offset: number
  readonly peak: number
  readonly cycle: number
  readonly weight: number
}

export interface LookAtAxisBinding {
  readonly paramId: string
  readonly scaleX?: number
  readonly scaleY?: number
  readonly scaleXY?: number

  readonly scaleYPos?: number
  readonly scaleYNeg?: number
  readonly channel: 'eye' | 'head' | 'body'
}

export interface LookAtBindingSpec {
  readonly bindings: readonly LookAtAxisBinding[]
}

export type MotionSide = 'left' | 'right'

export interface ModelSymmetrySpec {
  readonly negateParams?: readonly string[]
  readonly swapParams?: readonly (readonly [string, string])[]
  readonly swapParts?: readonly (readonly [string, string])[]
}

export interface ModelMotionRef {
  readonly id: string
  readonly group?: string
  readonly file: string
  readonly fadeIn?: number
  readonly fadeOut?: number
  readonly loop?: boolean
  readonly mirrorable?: boolean
  readonly defaultSide?: MotionSide
}

export interface ModelExpressionRef {
  readonly id: string
  readonly file?: string
  readonly spec?: ExpressionSpec
}

export interface Live2DModelGeometryFile {
  readonly parameters: readonly ParameterSpec[]
  readonly parts: readonly PartSpec[]
  readonly deformers: readonly DeformerSpec[]
  readonly meshes: readonly ArtMeshSpec[]
  readonly glues?: readonly GlueSpec[]
  readonly hitAreas?: readonly HitAreaSpec[]
  readonly groups?: readonly ParameterGroupSpec[]
}

export interface Live2DModelExpressionsFile {
  readonly baseParts?: Readonly<Record<string, number>>
  readonly defaultFadeInTime?: number
  readonly defaultFadeOutTime?: number
  readonly expressions: readonly ExpressionSpec[]
}

export interface Live2DModelSpec {
  readonly schema: 4
  readonly id: string
  readonly version: string
  readonly contentHash?: string
  readonly canvasWidth: number
  readonly canvasHeight: number
  readonly textures: readonly TexturePageSpec[]
  readonly parameters: readonly ParameterSpec[]
  readonly parts: readonly PartSpec[]
  readonly deformers: readonly DeformerSpec[]
  readonly meshes: readonly ArtMeshSpec[]
  readonly glues?: readonly GlueSpec[]
  readonly hitAreas?: readonly HitAreaSpec[]
  readonly groups?: readonly ParameterGroupSpec[]
  readonly pose?: PoseSpec
  readonly physics?: Physics3Json
  readonly expressions?: readonly ModelExpressionRef[]
  readonly motions?: readonly ModelMotionRef[]
  readonly breath?: readonly BreathChannelSpec[]
  readonly lookAt?: LookAtBindingSpec
  readonly symmetry?: ModelSymmetrySpec
}

export interface Live2DModelManifest extends Omit<
  Live2DModelSpec,
  'parameters' | 'parts' | 'deformers' | 'meshes'
> {
  readonly geometryFile?: string
  readonly poseFile?: string
  readonly physicsFile?: string
  readonly expressionsFile?: string
  readonly parameters?: readonly ParameterSpec[]
  readonly parts?: readonly PartSpec[]
  readonly deformers?: readonly DeformerSpec[]
  readonly meshes?: readonly ArtMeshSpec[]
}

export type MotionSegment =
  | {
      readonly kind: 'linear'
      readonly t0: number
      readonly v0: number
      readonly t1: number
      readonly v1: number
    }
  | {
      readonly kind: 'bezier'
      readonly t0: number
      readonly v0: number
      readonly t1: number
      readonly v1: number
      readonly t2: number
      readonly v2: number
      readonly t3: number
      readonly v3: number
      readonly restricted?: boolean
    }
  | {
      readonly kind: 'stepped'
      readonly t0: number
      readonly v0: number
      readonly t1: number
      readonly v1: number
    }
  | {
      readonly kind: 'inverseStepped'
      readonly t0: number
      readonly v0: number
      readonly t1: number
      readonly v1: number
    }

export interface MotionTrack {
  readonly target: 'Parameter' | 'PartOpacity' | 'Model'
  readonly id: string
  readonly segments: readonly MotionSegment[]
  readonly fadeIn?: number
  readonly fadeOut?: number
}

export interface MotionEvent {
  readonly time: number
  readonly value: string
}

export interface CubismMotion3Meta {
  readonly Duration: number
  readonly Fps?: number
  readonly Loop?: boolean
  readonly AreBeziersRestricted?: boolean
  readonly CurveCount?: number
  readonly TotalSegmentCount?: number
  readonly TotalPointCount?: number
  readonly FadeInTime?: number
  readonly FadeOutTime?: number
  readonly UserDataCount?: number
}

export interface CubismMotion3Curve {
  readonly Target: 'Parameter' | 'Model' | 'PartOpacity' | string
  readonly Id: string
  readonly FadeInTime?: number
  readonly FadeOutTime?: number
  readonly Segments: readonly number[]
}

export interface CubismMotion3Json {
  readonly Version: number
  readonly Meta: CubismMotion3Meta
  readonly Curves: readonly CubismMotion3Curve[]
  readonly UserData?: readonly { readonly Time: number; readonly Value: string }[]
}

export interface MotionClip {
  readonly id: string
  readonly group?: string
  readonly duration: number
  readonly fps: number
  readonly loop: boolean
  readonly fadeIn: number
  readonly fadeOut: number
  readonly mirrorable?: boolean
  readonly defaultSide?: MotionSide
  readonly tracks: readonly MotionTrack[]
  readonly events: readonly MotionEvent[]
}

export const MOTION_PRIORITY = {
  NONE: 0,
  IDLE: 1,
  NORMAL: 2,
  FORCE: 3,
} as const

export type MotionPriority = (typeof MOTION_PRIORITY)[keyof typeof MOTION_PRIORITY]

export type MotionBlendMode = 'override' | 'additive'

export interface PlayMotionOptions {
  readonly priority?: MotionPriority
  readonly layer?: number
  readonly blendMode?: MotionBlendMode
  readonly loop?: boolean
  readonly speed?: number
  readonly weight?: number
  readonly fadeIn?: number
  readonly fadeOut?: number
  readonly mirror?: boolean
  readonly side?: MotionSide | 'auto'
  readonly onFinish?: () => void
  readonly onEvent?: (eventValue: string) => void
}

export type VowelId = 'A' | 'I' | 'U' | 'E' | 'O' | 'REST'

export interface AudioLipSyncSample {
  readonly level: number
  readonly vowel: VowelId
  readonly openY: number
  readonly form: number
  readonly funnel: number
}

export interface SpeakTextOptions {
  readonly speed?: number
  readonly intensity?: number
  readonly onProgress?: (charIndex: number, progress: number) => void
  readonly onComplete?: () => void
}

export interface SpeakSession {
  readonly duration: number
  readonly text: string
  stop(): void
}

export type LightingPreset = 'light' | 'dark' | 'reader'

export interface ThemeLightingConfig {
  readonly ambientTint: readonly [number, number, number]
  readonly brightness: number
  readonly saturation: number
  readonly rimColor: readonly [number, number, number]
  readonly rimStrength: number
}

export interface RenderViewTransform {
  readonly zoom: number
  readonly panX: number
  readonly panY: number
}

export type ParticleKind = 'pages' | 'sparkles' | 'rain' | 'zzz'

export interface ParticleBurstSpec {
  readonly kind: ParticleKind
  readonly x?: number
  readonly y?: number
  readonly count?: number
  readonly duration?: number
  readonly spread?: number
  readonly color?: string
}

export interface HitTestResult {
  readonly hit: boolean
  readonly hitAreaId: string | null
  readonly hitAreaName: string | null
  readonly meshId: string | null
  readonly canvasX: number
  readonly canvasY: number
}

export interface ModelLoadOptions {
  readonly crossfadeDuration?: number
  readonly expressionId?: string
  readonly idleMotionId?: string
}

export interface RenderFrameState {
  readonly model: Live2DModelRuntimeView | null
  readonly lighting: ThemeLightingConfig
  readonly masterAlpha: number
  readonly time: number
  readonly view: RenderViewTransform
}

export interface Live2DModelRuntimeView {
  readonly spec: Live2DModelSpec
  readonly meshes: readonly ArtMeshRuntimeView[]
  readonly drawOrderIndices: Int32Array
  readonly meshIndexById: ReadonlyMap<string, number>
  readonly hitAreas: readonly HitAreaRuntimeView[]
}

export interface ArtMeshRuntimeView {
  readonly spec: ArtMeshSpec
  readonly textureIndex: number
  readonly vertexCount: number
  readonly deformedPositions: Float32Array
  readonly uvs: Float32Array
  readonly indices: Uint16Array
  readonly uvMinU: number
  readonly uvMinV: number
  readonly uvMaxU: number
  readonly uvMaxV: number
  readonly maskIndices: Int32Array
  readonly invertMask: boolean
  readonly blendMode: PartBlendMode
  readonly culling: boolean
  readonly multiplyColor: Float32Array
  readonly screenColor: Float32Array
  readonly baseOpacity: number
  mirrored: boolean
  liveOpacity: number
  liveDrawOrder: number
  deformedMinX: number
  deformedMinY: number
  deformedMaxX: number
  deformedMaxY: number
  bufferDirty: boolean
}

export interface HitAreaRuntimeView {
  readonly id: string
  readonly name: string
  readonly meshIndices: Int32Array
}

export interface Live2DRendererOptions {
  readonly dpr?: number
  readonly antialias?: boolean
  readonly premultipliedAlpha?: boolean
  readonly maxCacheEntries?: number
}

export interface RenderFrameStats {
  readonly drawCalls: number
  readonly maskPasses: number
  readonly batches: number
  readonly triangles: number
  readonly vertices: number
}

export interface ILive2DRenderer {
  attach(canvas: HTMLCanvasElement): void
  loadModel(model: Live2DModelRuntimeView, baseUrl?: string): Promise<void>
  render(state: RenderFrameState, dt?: number): void
  resize(width: number, height: number, dpr?: number): void
  emitBurst(spec: ParticleBurstSpec): void
  hasActiveParticles(): boolean
  hitTest(clientX: number, clientY: number): HitTestResult
  setLighting(lighting: ThemeLightingConfig): void
  isContextReady(): boolean
  getLastFrameStats?(): RenderFrameStats
  dispose(): void
}

export interface ILive2DController {
  loadModel(spec: Live2DModelSpec, baseUrl?: string, options?: ModelLoadOptions): Promise<void>
  setModel(spec: Live2DModelSpec): void
  getModelSpec(): Live2DModelSpec | null
  attachRenderer(renderer: ILive2DRenderer | null): void
  getRenderer(): ILive2DRenderer | null
  step(dt: number, externalForce?: PhysicsExternalForce): RenderFrameState
  tick(dt: number, externalForce?: PhysicsExternalForce): RenderFrameState
  isActive(): boolean
  setParam(id: string, value: number, weight?: number): void
  addParam(id: string, delta: number, weight?: number): void
  getParam(id: string): number
  setParamOverride(id: string, value: number | null): void
  setPartOpacity(partId: string, opacity: number): void
  getPartOpacity(partId: string): number
  registerExpression(spec: ExpressionSpec): void
  registerExp3(id: string, json: CubismExp3Json): ExpressionSpec
  setExpression(id: string, fadeInSec?: number): boolean
  clearExpression(fadeOutSec?: number): void
  getExpression(): string | null
  setPose(partId: string): boolean
  registerMotion(clip: MotionClip): void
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
  ): MotionClip
  getMotion(id: string): MotionClip | undefined
  clearMotions(): void
  playMotion(idOrClip: string | MotionClip, options?: PlayMotionOptions): boolean
  playGroup(group: string, options?: PlayMotionOptions): boolean
  stopMotions(): void
  setLookTarget(x: number, y: number): void
  clearLookTarget(): void
  setGazeEnabled(enabled: boolean): void
  speakText(text: string, options?: SpeakTextOptions): SpeakSession
  stopSpeaking(): void
  setAudioLevel(level: number, vowelHint?: VowelId): void
  attachAnalyser(analyser: AnalyserNode): void
  attachAudioElement(element: HTMLMediaElement, audioContext?: AudioContext): AnalyserNode | null
  attachMediaStream(stream: MediaStream, audioContext?: AudioContext): AnalyserNode | null
  feedAudioPcm(pcm: Float32Array, sampleRate?: number): AudioLipSyncSample
  detachAudio(): void
  isSpeaking(): boolean
  injectImpulse(rigId: string, dx: number, dy?: number): void
  setDragTarget(rigId: string, dx: number, dy?: number): void
  clearDragTarget(rigId: string): void
  setPhysicsConfig(patch: Partial<PhysicsConfig>): void
  getPhysicsConfig(): Readonly<PhysicsConfig>
  setPhysicsColliders(colliders: readonly Physics3ColliderSpec[]): void
  getPhysicsColliders(): readonly Physics3ColliderSpec[]
  setLighting(lighting: LightingPreset | Partial<ThemeLightingConfig>): void
  getLighting(): Readonly<ThemeLightingConfig>
  setView(view: Partial<RenderViewTransform>): void
  emitBurst(spec: ParticleBurstSpec): void
  hitTest(clientX: number, clientY: number): HitTestResult
  setReducedMotion(enabled: boolean): void
  getFrameState(): RenderFrameState
  reset(): void
  dispose(): void
}

export interface Live2DRuntimeOptions {
  readonly canvas: HTMLCanvasElement
  readonly controller?: ILive2DController
  readonly renderer?: ILive2DRenderer
  readonly activeFps?: number
  readonly idleFps?: number
  readonly maxFps?: number
  readonly respectReducedMotion?: boolean
  readonly pauseWhenHidden?: boolean
  readonly pauseWhenOffscreen?: boolean
  readonly onContextLost?: () => void
  readonly onContextRestored?: () => void
  readonly onFrame?: (state: RenderFrameState, dt: number) => void
}

export interface SchemaValidationIssue {
  readonly path: string
  readonly message: string
}

export interface SchemaValidationResult {
  readonly valid: boolean
  readonly issues: readonly SchemaValidationIssue[]
}
