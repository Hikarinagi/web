import type {
  CubismExp3Json,
  CubismMotion3Json,
  Live2DModelSpec,
  Physics3Json,
} from '../../src/schema/types.js'

export function createSampleModel(): Live2DModelSpec {
  const physics: Physics3Json = {
    Version: 3,
    Meta: {
      Fps: 60,
      EffectiveForces: {
        Gravity: { X: 0, Y: -1 },
        Wind: { X: 0, Y: 0 },
      },
    },
    PhysicsSettings: [
      {
        Id: 'PhysicsStrandA',
        Input: [
          { Source: { Target: 'Parameter', Id: 'ParamTiltX' }, Weight: 60, Type: 'X' },
          { Source: { Target: 'Parameter', Id: 'ParamRollZ' }, Weight: 40, Type: 'Angle' },
        ],
        Output: [
          {
            Destination: { Target: 'Parameter', Id: 'ParamStrandA' },
            VertexIndex: 1,
            Scale: 10,
            Weight: 100,
            Type: 'Angle',
          },
          {
            Destination: { Target: 'Parameter', Id: 'ParamStrandTip' },
            VertexIndex: 2,
            Scale: 12,
            Weight: 100,
            Type: 'Angle',
          },
        ],
        Vertices: [
          { Position: { X: 0, Y: 0 }, Mobility: 1, Delay: 1, Acceleration: 1, Radius: 0 },
          { Position: { X: 0, Y: 10 }, Mobility: 0.9, Delay: 0.85, Acceleration: 1.4, Radius: 10 },
          { Position: { X: 0, Y: 22 }, Mobility: 0.85, Delay: 0.75, Acceleration: 1.5, Radius: 12 },
        ],
        Normalization: {
          Position: { Minimum: -10, Default: 0, Maximum: 10 },
          Angle: { Minimum: -10, Default: 0, Maximum: 10 },
        },
      },
    ],
  }

  return {
    schema: 4,
    id: 'test-puppet',
    version: '1.0.0',
    contentHash: 'hash-test-puppet-v1',
    canvasWidth: 512,
    canvasHeight: 512,
    textures: [{ src: 'atlas_0.png', width: 512, height: 512 }],
    parameters: [
      { id: 'ParamTiltX', min: -30, max: 30, defaultValue: 0 },
      { id: 'ParamTiltY', min: -30, max: 30, defaultValue: 0 },
      { id: 'ParamRollZ', min: -30, max: 30, defaultValue: 0 },
      { id: 'ParamSpin', min: -180, max: 180, defaultValue: 0, repeat: true },
      { id: 'ParamEyeOpenL', min: 0, max: 1, defaultValue: 1 },
      { id: 'ParamEyeOpenR', min: 0, max: 1, defaultValue: 1 },
      { id: 'ParamMouthOpen', min: 0, max: 1, defaultValue: 0 },
      { id: 'ParamLayerSwap', min: 0, max: 1, defaultValue: 0 },
      { id: 'ParamStrandA', min: -1, max: 1, defaultValue: 0 },
      { id: 'ParamStrandTip', min: -1, max: 1, defaultValue: 0 },
      { id: 'ParamBreath', min: 0, max: 1, defaultValue: 0 },
      { id: 'ParamEyeBallX', min: -1, max: 1, defaultValue: 0 },
      { id: 'ParamEyeBallY', min: -1, max: 1, defaultValue: 0 },
    ],
    parts: [
      { id: 'PartRoot', opacity: 1 },
      { id: 'PartCore', parentId: 'PartRoot', opacity: 1 },
      { id: 'PartPoseA', parentId: 'PartRoot', opacity: 1 },
      { id: 'PartPoseB', parentId: 'PartRoot', opacity: 0 },
      { id: 'PartPoseBLink', parentId: 'PartRoot', opacity: 0 },
    ],
    deformers: [
      {
        kind: 'rotation',
        id: 'DefRoot',
        origin: [256, 300],
        axes: [{ paramId: 'ParamRollZ', keys: [-30, 0, 30] }],
        keyforms: [
          [0, 0, -30, 1, 1],
          [0, 0, 0, 1, 1],
          [0, 0, 30, 1, 1],
        ],
      },
      {
        kind: 'warp',
        id: 'DefTiltWarp',
        parentId: 'DefRoot',
        cols: 1,
        rows: 1,
        bounds: { x: 156, y: 156, w: 200, h: 200 },
        axes: [{ paramId: 'ParamTiltX', keys: [-30, 0, 30] }],
        keyformMode: 'delta',
        keyforms: [
          [-20, 0, -20, 0, -10, 0, -10, 0],
          [0, 0, 0, 0, 0, 0, 0, 0],
          [20, 0, 20, 0, 10, 0, 10, 0],
        ],
      },
      {
        kind: 'rotation',
        id: 'DefStrand',
        parentId: 'DefTiltWarp',
        origin: [256, 200],
        axes: [{ paramId: 'ParamStrandA', keys: [-1, 0, 1] }],
        keyforms: [
          [0, 0, -25, 1, 1],
          [0, 0, 0, 1, 1],
          [0, 0, 25, 1, 1],
        ],
      },
    ],
    meshes: [
      {
        id: 'MeshMaskA',
        partId: 'PartCore',
        parentDeformerId: 'DefTiltWarp',
        textureIndex: 0,
        bounds: { x: 180, y: 180, w: 80, h: 80 },
        atlasRect: { x: 0, y: 0, w: 80, h: 80 },
        drawOrder: 100,
        opacity: 0,
      },

      {
        id: 'MeshMaskB',
        partId: 'PartCore',
        parentDeformerId: 'DefTiltWarp',
        textureIndex: 0,
        bounds: { x: 240, y: 180, w: 80, h: 80 },
        atlasRect: { x: 80, y: 0, w: 80, h: 80 },
        drawOrder: 101,
        opacity: 1,
      },

      {
        id: 'MeshPrimary',
        partId: 'PartCore',
        parentDeformerId: 'DefTiltWarp',
        textureIndex: 0,
        vertices: [200, 180, 312, 180, 312, 300, 200, 300],
        uvs: [0.1, 0.1, 0.5, 0.1, 0.5, 0.5, 0.1, 0.5],
        indices: [0, 1, 2, 0, 2, 3],
        drawOrder: 200,
        culling: true,
        multiplyColor: [1, 0.95, 0.9, 1],
        screenColor: [0.05, 0.02, 0.0, 1],
        vertexAxes: [{ paramId: 'ParamTiltY', keys: [-30, 0, 30] }],
        vertexKeyforms: [
          [0, 10, 0, 10, 0, 10, 0, 10],
          [0, 0, 0, 0, 0, 0, 0, 0],
          [0, -10, 0, -10, 0, -10, 0, -10],
        ],
        drawOrderAxes: [{ paramId: 'ParamLayerSwap', keys: [0, 1] }],
        drawOrderKeyforms: [200, 500],
      },

      {
        id: 'MeshClipped',
        partId: 'PartCore',
        parentDeformerId: 'DefStrand',
        textureIndex: 0,
        bounds: { x: 180, y: 180, w: 140, h: 80 },
        atlasRect: { x: 0, y: 80, w: 140, h: 80 },
        drawOrder: 300,
        maskIds: ['MeshMaskA', 'MeshMaskB'],
        invertMask: false,
      },

      {
        id: 'MeshInverted',
        partId: 'PartPoseA',
        parentDeformerId: 'DefRoot',
        textureIndex: 0,
        bounds: { x: 160, y: 160, w: 180, h: 180 },
        atlasRect: { x: 160, y: 80, w: 180, h: 180 },
        drawOrder: 350,
        maskIds: ['MeshMaskA'],
        invertMask: true,
      },

      {
        id: 'MeshPoseB',
        partId: 'PartPoseB',
        parentDeformerId: 'DefRoot',
        textureIndex: 0,
        bounds: { x: 180, y: 260, w: 150, h: 120 },
        atlasRect: { x: 160, y: 260, w: 150, h: 120 },
        drawOrder: 360,
      },

      {
        id: 'MeshHitTop',
        partId: 'PartCore',
        parentDeformerId: 'DefTiltWarp',
        textureIndex: 0,
        bounds: { x: 200, y: 100, w: 112, h: 60 },
        atlasRect: { x: 0, y: 0, w: 4, h: 4 },
        drawOrder: 900,
        opacity: 0,
      },
    ],
    hitAreas: [
      { id: 'HitAreaTop', name: 'Top', meshIds: ['MeshHitTop'] },
      { id: 'HitAreaCore', name: 'Core', meshIds: ['MeshPrimary'] },
    ],
    groups: [
      { target: 'Parameter', name: 'EyeBlink', ids: ['ParamEyeOpenL', 'ParamEyeOpenR'] },
      { target: 'Parameter', name: 'LipSync', ids: ['ParamMouthOpen'] },
    ],
    pose: {
      fadeInTime: 0.4,
      groups: [[{ id: 'PartPoseA' }, { id: 'PartPoseB', link: ['PartPoseBLink'] }]],
    },
    physics,
    breath: [
      { paramId: 'ParamTiltX', offset: 0, peak: 4, cycle: 6.5345, weight: 0.5 },
      { paramId: 'ParamBreath', offset: 0.5, peak: 0.5, cycle: 3.2345, weight: 1.0 },
    ],
    lookAt: {
      bindings: [
        { paramId: 'ParamTiltX', scaleX: 24, channel: 'head' },
        { paramId: 'ParamTiltY', scaleY: 18, channel: 'head' },
        { paramId: 'ParamEyeBallX', scaleX: 1, channel: 'eye' },
        { paramId: 'ParamEyeBallY', scaleY: 1, channel: 'eye' },
      ],
    },
  }
}

export function createSampleMotion3(overrides?: Partial<CubismMotion3Json>): CubismMotion3Json {
  return {
    Version: 3,
    Meta: {
      Duration: 2.0,
      Fps: 30,
      Loop: false,
      AreBeziersRestricted: true,
      FadeInTime: 0.4,
      FadeOutTime: 0.4,
    },
    Curves: [
      {
        Target: 'Parameter',
        Id: 'ParamTiltX',
        Segments: [0, 0, 1, 0.3, 10, 0.7, 20, 1.0, 20, 0, 2.0, 10],
      },
      {
        Target: 'Parameter',
        Id: 'ParamRollZ',
        FadeInTime: 0.2,
        Segments: [0, 0, 0, 1.0, 15, 0, 2.0, 5],
      },
    ],
    UserData: [
      { Time: 0.5, Value: 'MidBeat' },
      { Time: 1.5, Value: 'LateBeat' },
    ],
    ...overrides,
  }
}

export function createSampleExp3(): CubismExp3Json {
  return {
    Type: 'Live2D Expression',
    FadeInTime: 0.3,
    FadeOutTime: 0.3,
    Parameters: [
      { Id: 'ParamTiltX', Value: 8, Blend: 'Add' },
      { Id: 'ParamEyeOpenL', Value: 0.5, Blend: 'Multiply' },
      { Id: 'ParamMouthOpen', Value: 0.7, Blend: 'Overwrite' },
    ],
  }
}
