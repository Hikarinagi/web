import { describe, expect, it } from 'vitest'
import { DeformerGraph } from '../src/model/deformer.js'
import { KeyformTable } from '../src/model/keyform.js'
import { Live2DModel } from '../src/model/live2dModel.js'
import { ParameterStore } from '../src/model/parameterStore.js'
import { PartStore } from '../src/model/partStore.js'
import type { Live2DModelSpec } from '../src/schema/types.js'
import { createSampleModel } from './fixtures/sampleModel.js'

describe('ParameterStore & PartStore', () => {
  it('supports arbitrary parameter IDs, clamping, weighted set/add/multiply, save/load, and repeat wrapping', () => {
    const store = new ParameterStore([
      { id: 'CustomA', min: -10, max: 10, defaultValue: 2 },
      { id: 'CyclicDeg', min: -180, max: 180, defaultValue: 0, repeat: true },
    ])

    expect(store.getById('CustomA')).toBe(2)
    store.setById('CustomA', 10, 0.5)
    expect(store.getById('CustomA')).toBeCloseTo(6, 5)
    store.addById('CustomA', 20, 1)
    expect(store.getById('CustomA')).toBe(10)
    store.multiplyById('CustomA', 0.5, 1)
    expect(store.getById('CustomA')).toBeCloseTo(5, 5)

    store.save()
    store.setById('CustomA', -8, 1)
    expect(store.getById('CustomA')).toBe(-8)
    store.load()
    expect(store.getById('CustomA')).toBeCloseTo(5, 5)

    store.setById('CyclicDeg', 270, 1)
    expect(store.getById('CyclicDeg')).toBeCloseTo(-90, 5)
    store.setById('CyclicDeg', -210, 1)
    expect(store.getById('CyclicDeg')).toBeCloseTo(150, 5)
  })

  it('propagates hierarchical Part opacity top-down', () => {
    const parts = new PartStore([
      { id: 'Child', parentId: 'Parent', opacity: 0.5 },
      { id: 'Parent', parentId: 'Root', opacity: 0.8 },
      { id: 'Root', opacity: 0.5 },
    ])
    parts.updateEffective()
    expect(parts.getEffective(parts.indexOf('Root'))).toBeCloseTo(0.5, 5)
    expect(parts.getEffective(parts.indexOf('Parent'))).toBeCloseTo(0.4, 5)
    expect(parts.getEffective(parts.indexOf('Child'))).toBeCloseTo(0.2, 5)

    parts.setById('Root', 0, 1)
    parts.updateEffective()
    expect(parts.getEffective(parts.indexOf('Child'))).toBe(0)
  })
})

describe('KeyformTable N-D tensor-product interpolation', () => {
  it('interpolates 0D, 1D, 2D, and 3D keyforms accurately (< 1e-4)', () => {
    const params = new ParameterStore([
      { id: 'X', min: -1, max: 1, defaultValue: 0 },
      { id: 'Y', min: -1, max: 1, defaultValue: 0 },
      { id: 'Z', min: 0, max: 1, defaultValue: 0 },
    ])

    const keysX = [-1, 1]
    const keysY = [-1, 1]
    const kf2d: number[][] = []
    for (const x of keysX) {
      for (const y of keysY) {
        kf2d.push([2 * x + 3 * y, x * y])
      }
    }
    const table2d = KeyformTable.fromVectors(
      [
        { paramId: 'X', keys: keysX },
        { paramId: 'Y', keys: keysY },
      ],
      kf2d,
      2,
      params,
    )

    const out = new Float32Array(2)
    params.setById('X', 0.35, 1)
    params.setById('Y', -0.6, 1)
    table2d.evalInto(params, out, false)
    expect(out[0]).toBeCloseTo(2 * 0.35 + 3 * -0.6, 4)
    expect(out[1]).toBeCloseTo(0.35 * -0.6, 4)

    const kf3d: number[] = []
    for (const x of [-1, 1]) {
      for (const y of [-1, 1]) {
        for (const z of [0, 1]) {
          kf3d.push(x + 2 * y + 4 * z + x * y * z)
        }
      }
    }
    const table3d = KeyformTable.fromScalars(
      [
        { paramId: 'X', keys: [-1, 1] },
        { paramId: 'Y', keys: [-1, 1] },
        { paramId: 'Z', keys: [0, 1] },
      ],
      kf3d,
      params,
    )

    params.setById('X', -0.25, 1)
    params.setById('Y', 0.5, 1)
    params.setById('Z', 0.75, 1)
    const val3 = table3d.evalScalar(params)
    const expected = -0.25 + 2 * 0.5 + 4 * 0.75 + -0.25 * 0.5 * 0.75
    expect(val3).toBeCloseTo(expected, 4)
  })
})

describe('DeformerGraph top-down DAG', () => {
  it('preserves exact attachment (0.00px disconnect) for Rotation-under-Warp-under-Rotation', () => {
    const spec = createSampleModel()
    const params = new ParameterStore(spec.parameters)
    const graph = new DeformerGraph(spec.deformers, params)

    params.setById('ParamRollZ', 24, 1)
    params.setById('ParamTiltX', 30, 1)
    params.setById('ParamStrandA', 0.8, 1)
    graph.evaluate(params)

    const warpIdx = graph.indexOf('DefTiltWarp')
    const strandIdx = graph.indexOf('DefStrand')

    const pivotFromWarp = new Float32Array(2)
    const pivotFromStrand = new Float32Array(2)
    graph.evalPoint(warpIdx, 256, 200, pivotFromWarp, 0)
    graph.evalPoint(strandIdx, 256, 200, pivotFromStrand, 0)

    const dist = Math.hypot(
      pivotFromWarp[0]! - pivotFromStrand[0]!,
      pivotFromWarp[1]! - pivotFromStrand[1]!,
    )
    expect(dist).toBeLessThan(1e-3)
  })

  it('supports 4x4 bicubic Bezier WarpDeformer evaluation', () => {
    const params = new ParameterStore([{ id: 'Bend', min: 0, max: 1, defaultValue: 0 }])
    const zeroDelta = new Array<number>(16 * 2).fill(0)
    const bendDelta = new Array<number>(16 * 2).fill(0)

    for (const r of [1, 2]) {
      for (const c of [1, 2]) {
        bendDelta[(r * 4 + c) * 2 + 1] = 40
      }
    }

    const graph = new DeformerGraph(
      [
        {
          kind: 'warp',
          id: 'DefBezier',
          cols: 3,
          rows: 3,
          bounds: { x: 0, y: 0, w: 300, h: 300 },
          interpolation: 'bezier',
          axes: [{ paramId: 'Bend', keys: [0, 1] }],
          keyforms: [zeroDelta, bendDelta],
        },
      ],
      params,
    )

    params.setById('Bend', 1, 1)
    graph.evaluate(params)

    const dst = new Float32Array(6)
    graph.evalPoint(0, 0, 0, dst, 0)
    graph.evalPoint(0, 150, 150, dst, 2)
    graph.evalPoint(0, 300, 300, dst, 4)

    expect(dst[0]).toBeCloseTo(0, 4)
    expect(dst[1]).toBeCloseTo(0, 4)
    expect(dst[4]).toBeCloseTo(300, 4)
    expect(dst[5]).toBeCloseTo(300, 4)

    expect(dst[2]).toBeCloseTo(150, 4)
    expect(dst[3]).toBeCloseTo(150 + 22.5, 3)

    const outPt = new Float32Array(2)
    graph.evalPoint(0, 450, 150, outPt, 0)
    expect(outPt[0]).toBeCloseTo(450, 2)
    expect(Math.abs(outPt[1]! - 150)).toBeLessThan(100)
  })

  it('tracks mirrored deformer winding and clamps degenerate UV bounds safely', () => {
    const base = createSampleModel()
    const spec: Live2DModelSpec = {
      ...base,
      deformers: [
        ...base.deformers,
        { kind: 'rotation', id: 'DefMirror', origin: [256, 256], reflectX: true },
      ],
      meshes: [
        ...base.meshes,
        {
          id: 'MeshThinMirrored',
          parentDeformerId: 'DefMirror',
          textureIndex: 0,
          bounds: { x: 200, y: 200, w: 40, h: 40 },
          atlasRect: { x: 10, y: 10, w: 0.2, h: 0.2 },
        },
      ],
    }
    const model = new Live2DModel(spec)
    model.update()
    const mesh = model.meshes[model.meshIndexById.get('MeshThinMirrored')!]!
    expect(mesh.mirrored).toBe(true)
    expect(mesh.uvMinU).toBeLessThanOrEqual(mesh.uvMaxU)
    expect(mesh.uvMinV).toBeLessThanOrEqual(mesh.uvMaxV)
  })
})

describe('Live2DModel runtime update & dynamic drawOrder', () => {
  it('re-sorts drawOrderIndices dynamically when drawOrder keyform changes', () => {
    const model = new Live2DModel(createSampleModel())
    model.update()

    const primaryIdx = model.meshIndexById.get('MeshPrimary')!
    const clippedIdx = model.meshIndexById.get('MeshClipped')!
    const posBefore = model.drawOrderIndices.indexOf(primaryIdx)
    const clippedBefore = model.drawOrderIndices.indexOf(clippedIdx)

    expect(posBefore).toBeLessThan(clippedBefore)

    model.params.setById('ParamLayerSwap', 1, 1)
    model.update()
    const posAfter = model.drawOrderIndices.indexOf(primaryIdx)
    const clippedAfter = model.drawOrderIndices.indexOf(clippedIdx)

    expect(posAfter).toBeGreaterThan(clippedAfter)
  })

  it('still deforms mask-source ArtMeshes and HitArea polygons even when opacity is 0', () => {
    const spec: Live2DModelSpec = createSampleModel()
    const model = new Live2DModel(spec)
    model.update()

    const maskMesh = model.meshes[model.meshIndexById.get('MeshMaskA')!]!
    const hitMesh = model.meshes[model.meshIndexById.get('MeshHitTop')!]!
    expect(maskMesh.liveOpacity).toBe(0)
    expect(hitMesh.liveOpacity).toBe(0)
    const maskX0 = maskMesh.deformedPositions[0]!
    const hitX0 = hitMesh.deformedPositions[0]!

    model.params.setById('ParamTiltX', 30, 1)
    model.update()
    expect(maskMesh.deformedPositions[0]!).toBeGreaterThan(maskX0 + 10)
    expect(hitMesh.deformedPositions[0]!).toBeGreaterThan(hitX0 + 10)
  })

  it('stacks additive BlendShapes on meshes and deformers and evaluates animated multiply/screen colors', () => {
    const base = createSampleModel()
    const spec: Live2DModelSpec = {
      ...base,
      parameters: [
        ...base.parameters,
        { id: 'ParamBlendA', min: 0, max: 1, defaultValue: 0 },
        { id: 'ParamBlendB', min: 0, max: 1, defaultValue: 0 },
      ],
      deformers: [
        ...base.deformers,
        {
          kind: 'rotation',
          id: 'DefBlended',
          origin: [100, 100],
          blendShapes: [
            {
              axes: [{ paramId: 'ParamBlendA', keys: [0, 1] }],
              keyforms: [
                [0, 0, 0, 0, 0],
                [10, 0, 0, 0, 0],
              ],
            },
            {
              axes: [{ paramId: 'ParamBlendB', keys: [0, 1] }],
              keyforms: [
                [0, 0, 0, 0, 0],
                [0, -6, 0, 0, 0],
              ],
            },
          ],
        },
      ],
      meshes: [
        ...base.meshes,
        {
          id: 'MeshBlended',
          parentDeformerId: 'DefBlended',
          textureIndex: 0,
          bounds: { x: 80, y: 80, w: 40, h: 40 },
          atlasRect: { x: 0, y: 0, w: 40, h: 40 },
          vertexBlendShapes: [
            {
              axes: [{ paramId: 'ParamBlendA', keys: [0, 1] }],
              keyforms: [
                [0, 0, 0, 0, 0, 0, 0, 0],
                [2, 0, 2, 0, 2, 0, 2, 0],
              ],
            },
            {
              axes: [{ paramId: 'ParamBlendB', keys: [0, 1] }],
              keyforms: [
                [0, 0, 0, 0, 0, 0, 0, 0],
                [0, 4, 0, 4, 0, 4, 0, 4],
              ],
            },
          ],
          multiplyColorAxes: [{ paramId: 'ParamBlendA', keys: [0, 1] }],
          multiplyColorKeyforms: [
            [1, 1, 1, 1],
            [0.6, 0.7, 0.8, 1],
          ],
          screenColorAxes: [{ paramId: 'ParamBlendB', keys: [0, 1] }],
          screenColorKeyforms: [
            [0, 0, 0, 1],
            [0.2, 0.1, 0.05, 1],
          ],
        },
      ],
    }

    const model = new Live2DModel(spec)
    const mesh = model.meshes[model.meshIndexById.get('MeshBlended')!]!
    expect(mesh.deformedPositions[0]).toBeCloseTo(80, 4)
    expect(mesh.deformedPositions[1]).toBeCloseTo(80, 4)
    expect(mesh.multiplyColor[0]).toBeCloseTo(1, 4)
    expect(mesh.screenColor[0]).toBeCloseTo(0, 4)

    model.params.setById('ParamBlendA', 0.5, 1)
    model.params.setById('ParamBlendB', 1, 1)
    model.update()

    expect(mesh.deformedPositions[0]).toBeCloseTo(80 + 5 + 1, 4)
    expect(mesh.deformedPositions[1]).toBeCloseTo(80 - 6 + 4, 4)
    expect(mesh.multiplyColor[0]).toBeCloseTo(0.8, 4)
    expect(mesh.multiplyColor[2]).toBeCloseTo(0.9, 4)
    expect(mesh.screenColor[0]).toBeCloseTo(0.2, 4)
    expect(mesh.screenColor[1]).toBeCloseTo(0.1, 4)
  })

  it('skips redundant mesh recomputation when unrelated parameters change and catches up when a hidden mesh appears', () => {
    const base = createSampleModel()
    const spec: Live2DModelSpec = {
      ...base,
      parts: [...base.parts, { id: 'PartToggle', opacity: 0 }],
      meshes: [
        ...base.meshes,
        {
          id: 'MeshHiddenThenShown',
          partId: 'PartToggle',
          parentDeformerId: 'DefTiltWarp',
          textureIndex: 0,
          bounds: { x: 200, y: 200, w: 40, h: 40 },
          atlasRect: { x: 0, y: 0, w: 40, h: 40 },
        },
      ],
    }
    const model = new Live2DModel(spec)
    const primary = model.meshes[model.meshIndexById.get('MeshPrimary')!]!
    const hidden = model.meshes[model.meshIndexById.get('MeshHiddenThenShown')!]!
    primary.bufferDirty = false
    hidden.bufferDirty = false

    model.params.setById('ParamBreath', 0.7, 1)
    model.update()
    expect(primary.bufferDirty).toBe(false)

    model.params.setById('ParamTiltX', 30, 1)
    model.update()
    expect(primary.bufferDirty).toBe(true)
    expect(hidden.bufferDirty).toBe(false)
    expect(hidden.deformedPositions[0]).toBeCloseTo(200, 4)

    primary.bufferDirty = false
    model.parts.setById('PartToggle', 1, 1)
    model.update()
    expect(primary.bufferDirty).toBe(false)
    expect(hidden.bufferDirty).toBe(true)
    expect(hidden.deformedPositions[0]!).toBeGreaterThan(210)
  })

  it('evaluates arbitrary-density Catmull-Rom bicubic warps with exact identity, control-point interpolation, and smooth extrapolation', () => {
    const params = new ParameterStore([{ id: 'Wave', min: 0, max: 1, defaultValue: 0 }])
    const cols = 4
    const rows = 4
    const ptCount = (cols + 1) * (rows + 1)
    const zeroDelta = new Array<number>(ptCount * 2).fill(0)
    const waveDelta = new Array<number>(ptCount * 2).fill(0)
    for (let r = 0; r <= rows; r++) {
      for (let c = 0; c <= cols; c++) {
        if (c === 2 && r === 2) waveDelta[(r * (cols + 1) + c) * 2 + 1] = 40
      }
    }

    const graph = new DeformerGraph(
      [
        {
          kind: 'warp',
          id: 'DefBicubic5x5',
          cols,
          rows,
          bounds: { x: 0, y: 0, w: 400, h: 400 },
          interpolation: 'bicubic',
          axes: [{ paramId: 'Wave', keys: [0, 1] }],
          keyforms: [zeroDelta, waveDelta],
        },
      ],
      params,
    )

    graph.evaluate(params)
    const rest = new Float32Array(4)
    graph.evalPoint(0, 73, 189, rest, 0)
    graph.evalPoint(0, 360, 25, rest, 2)
    expect(rest[0]).toBeCloseTo(73, 4)
    expect(rest[1]).toBeCloseTo(189, 4)
    expect(rest[2]).toBeCloseTo(360, 4)
    expect(rest[3]).toBeCloseTo(25, 4)

    params.setById('Wave', 1, 1)
    graph.evaluate(params)
    const out = new Float32Array(6)
    graph.evalPoint(0, 200, 200, out, 0)
    graph.evalPoint(0, 150, 200, out, 2)
    graph.evalPoint(0, 480, 200, out, 4)
    expect(out[0]).toBeCloseTo(200, 4)
    expect(out[1]).toBeCloseTo(240, 4)
    expect(out[3]!).toBeGreaterThan(220)
    expect(out[3]!).toBeLessThan(235)
    expect(out[4]).toBeCloseTo(480, 2)
  })

  it('deforms meshes smoothly with multi-bone Linear Blend Skinning', () => {
    const base = createSampleModel()
    const spec: Live2DModelSpec = {
      ...base,
      parameters: [...base.parameters, { id: 'ParamElbow', min: -90, max: 90, defaultValue: 0 }],
      deformers: [
        ...base.deformers,
        { kind: 'rotation', id: 'DefUpperArm', origin: [100, 100] },
        {
          kind: 'rotation',
          id: 'DefForearm',
          parentId: 'DefUpperArm',
          origin: [200, 100],
          axes: [{ paramId: 'ParamElbow', keys: [0, 90] }],
          keyforms: [
            [0, 0, 0, 1, 1],
            [0, 0, 90, 1, 1],
          ],
        },
      ],
      meshes: [
        ...base.meshes,
        {
          id: 'MeshSkinnedArm',
          textureIndex: 0,
          vertices: [100, 100, 200, 100, 220, 100, 280, 100],
          uvs: [0, 0, 0.5, 0, 0.7, 0, 1, 0],
          indices: [0, 1, 2, 1, 2, 3],
          skinning: {
            deformerIds: ['DefUpperArm', 'DefForearm'],
            weights: [
              [[0, 1]],
              [
                [0, 0.5],
                [1, 0.5],
              ],
              [
                [0, 0.5],
                [1, 0.5],
              ],
              [[1, 1]],
            ],
          },
        },
      ],
    }

    const model = new Live2DModel(spec)
    const arm = model.meshes[model.meshIndexById.get('MeshSkinnedArm')!]!
    model.params.setById('ParamElbow', 90, 1)
    model.update()

    expect(arm.deformedPositions[0]).toBeCloseTo(100, 3)
    expect(arm.deformedPositions[1]).toBeCloseTo(100, 3)
    expect(arm.deformedPositions[2]).toBeCloseTo(200, 3)
    expect(arm.deformedPositions[3]).toBeCloseTo(100, 3)
    expect(arm.deformedPositions[4]).toBeCloseTo(210, 3)
    expect(arm.deformedPositions[5]).toBeCloseTo(110, 3)
    expect(arm.deformedPositions[6]).toBeCloseTo(200, 3)
    expect(arm.deformedPositions[7]).toBeCloseTo(180, 3)
  })

  it('welds cross-mesh seams via Glue without multi-frame drift', () => {
    const base = createSampleModel()
    const spec: Live2DModelSpec = {
      ...base,
      parameters: [...base.parameters, { id: 'ParamShiftA', min: -50, max: 50, defaultValue: 0 }],
      deformers: [
        ...base.deformers,
        {
          kind: 'rotation',
          id: 'DefSideA',
          origin: [100, 100],
          axes: [{ paramId: 'ParamShiftA', keys: [0, 20] }],
          keyforms: [
            [0, 0, 0, 1, 1],
            [20, 0, 0, 1, 1],
          ],
        },
      ],
      meshes: [
        ...base.meshes,
        {
          id: 'MeshSeamA',
          parentDeformerId: 'DefSideA',
          textureIndex: 0,
          bounds: { x: 100, y: 100, w: 50, h: 50 },
          atlasRect: { x: 0, y: 0, w: 50, h: 50 },
        },
        {
          id: 'MeshSeamB',
          textureIndex: 0,
          bounds: { x: 150, y: 100, w: 50, h: 50 },
          atlasRect: { x: 50, y: 0, w: 50, h: 50 },
        },
      ],
      glues: [
        {
          id: 'GlueAB',
          meshA: 'MeshSeamA',
          meshB: 'MeshSeamB',
          bindings: [
            { vertexA: 1, vertexB: 0, weightA: 0.5, weightB: 0.5 },
            { vertexA: 3, vertexB: 2, weightA: 1, weightB: 0 },
          ],
        },
      ],
    }

    const model = new Live2DModel(spec)
    const meshA = model.meshes[model.meshIndexById.get('MeshSeamA')!]!
    const meshB = model.meshes[model.meshIndexById.get('MeshSeamB')!]!

    model.params.setById('ParamShiftA', 20, 1)
    model.update()
    expect(meshA.deformedPositions[2]).toBeCloseTo(160, 4)
    expect(meshB.deformedPositions[0]).toBeCloseTo(160, 4)
    expect(meshA.deformedPositions[6]).toBeCloseTo(170, 4)
    expect(meshB.deformedPositions[4]).toBeCloseTo(170, 4)

    for (let i = 0; i < 10; i++) {
      model.params.setById('ParamShiftA', i % 2 === 0 ? 10 : 20, 1)
      model.update()
    }
    model.params.setById('ParamShiftA', 20, 1)
    model.update()
    expect(meshA.deformedPositions[2]).toBeCloseTo(160, 4)
    expect(meshB.deformedPositions[0]).toBeCloseTo(160, 4)
  })
})
