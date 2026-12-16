import type {
  BreathChannelSpec,
  LightingPreset,
  LookAtBindingSpec,
  PhysicsConfig,
  RenderViewTransform,
  ThemeLightingConfig,
} from './types.js'

export const DEFAULT_PHYSICS_CONFIG: Readonly<PhysicsConfig> = {
  enabled: true,
  gravityX: 0,
  gravityY: -1,
  windX: 0,
  windY: 0,
}

export function createPhysicsConfig(overrides?: Partial<PhysicsConfig>): PhysicsConfig {
  return { ...DEFAULT_PHYSICS_CONFIG, ...overrides }
}

export const DEFAULT_BREATH_CHANNELS: readonly BreathChannelSpec[] = [
  { paramId: 'ParamAngleX', offset: 0, peak: 15, cycle: 6.5345, weight: 0.5 },
  { paramId: 'ParamAngleY', offset: 0, peak: 8, cycle: 3.5345, weight: 0.5 },
  { paramId: 'ParamAngleZ', offset: 0, peak: 10, cycle: 5.5345, weight: 0.5 },
  { paramId: 'ParamBodyAngleX', offset: 0, peak: 4, cycle: 15.5345, weight: 0.5 },
  { paramId: 'ParamBreath', offset: 0.5, peak: 0.5, cycle: 3.2345, weight: 1.0 },
]

export const DEFAULT_LOOK_AT_BINDING: LookAtBindingSpec = {
  bindings: [
    { paramId: 'ParamEyeBallX', scaleX: 1.0, channel: 'eye' },
    { paramId: 'ParamEyeBallY', scaleYPos: 0.85, scaleYNeg: 1.0, channel: 'eye' },
    { paramId: 'ParamAngleX', scaleX: 30, channel: 'head' },
    { paramId: 'ParamAngleY', scaleY: 30, channel: 'head' },
    { paramId: 'ParamAngleZ', scaleXY: -30, channel: 'head' },
    { paramId: 'ParamBodyAngleX', scaleX: 10, channel: 'body' },
  ],
}

export const THEME_LIGHTING_PRESETS: Readonly<Record<LightingPreset, ThemeLightingConfig>> = {
  light: {
    ambientTint: [1.0, 1.0, 1.0],
    brightness: 1.0,
    saturation: 1.0,
    rimColor: [1.0, 0.98, 0.95],
    rimStrength: 0.0,
  },
  dark: {
    ambientTint: [0.89, 0.92, 1.02],
    brightness: 0.91,
    saturation: 0.95,
    rimColor: [0.72, 0.82, 1.0],
    rimStrength: 0.14,
  },
  reader: {
    ambientTint: [1.03, 0.98, 0.9],
    brightness: 0.97,
    saturation: 0.96,
    rimColor: [1.0, 0.91, 0.76],
    rimStrength: 0.1,
  },
}

export const DEFAULT_VIEW_TRANSFORM: Readonly<RenderViewTransform> = {
  zoom: 1,
  panX: 0,
  panY: 0,
}
