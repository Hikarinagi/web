import { describe, expect, it } from 'vitest'
import { assertValidModelSpec, validateModelSpec } from '../src/schema/validate.js'
import { resolveModelSpec } from '../src/schema/package.js'
import type { Live2DModelManifest, Live2DModelSpec } from '../src/schema/types.js'
import { createSampleModel } from './fixtures/sampleModel.js'

describe('Live2DModelSpec schema validation', () => {
  it('accepts a valid schema-4 model spec', () => {
    const spec = createSampleModel()
    const res = validateModelSpec(spec)
    expect(res.valid).toBe(true)
    expect(res.issues).toEqual([])
    expect(() => assertValidModelSpec(spec)).not.toThrow()
  })

  it('rejects wrong schema version and empty textures/meshes', () => {
    const bad = {
      ...createSampleModel(),
      schema: 3 as unknown as 4,
      textures: [],
      meshes: [],
    }
    const { valid, issues } = validateModelSpec(bad)
    expect(valid).toBe(false)
    expect(issues.some(i => i.path === 'schema')).toBe(true)
    expect(issues.some(i => i.path === 'textures')).toBe(true)
    expect(issues.some(i => i.path === 'meshes')).toBe(true)
    expect(() => assertValidModelSpec(bad)).toThrow(/Invalid Live2DModelSpec/)
  })

  it('detects duplicate parameter, part, deformer, and mesh IDs', () => {
    const base = createSampleModel()
    const bad: Live2DModelSpec = {
      ...base,
      parameters: [...base.parameters, base.parameters[0]!],
      parts: [...base.parts, base.parts[0]!],
      deformers: [...base.deformers, base.deformers[0]!],
      meshes: [...base.meshes, base.meshes[0]!],
    }
    const { issues } = validateModelSpec(bad)
    expect(issues.some(i => i.message.toLowerCase().includes('duplicate parameter id'))).toBe(true)
    expect(issues.some(i => i.message.toLowerCase().includes('duplicate part id'))).toBe(true)
    expect(issues.some(i => i.message.toLowerCase().includes('duplicate deformer id'))).toBe(true)
    expect(issues.some(i => i.message.toLowerCase().includes('duplicate mesh id'))).toBe(true)
  })

  it('detects deformer and part hierarchy cycles', () => {
    const base = createSampleModel()
    const bad: Live2DModelSpec = {
      ...base,
      parts: [
        { id: 'PartA', parentId: 'PartB' },
        { id: 'PartB', parentId: 'PartA' },
      ],
      deformers: [
        { kind: 'rotation', id: 'DefA', parentId: 'DefB', origin: [0, 0] },
        { kind: 'rotation', id: 'DefB', parentId: 'DefA', origin: [0, 0] },
      ],
    }
    const { issues } = validateModelSpec(bad)
    expect(issues.some(i => i.message.toLowerCase().includes('cycle') && i.path === 'parts')).toBe(
      true,
    )
    expect(
      issues.some(i => i.message.toLowerCase().includes('cycle') && i.path === 'deformers'),
    ).toBe(true)
  })

  it('rejects non-ascending axis keys and mismatched keyform product counts', () => {
    const base = createSampleModel()
    const bad: Live2DModelSpec = {
      ...base,
      deformers: [
        {
          kind: 'rotation',
          id: 'DefBad',
          origin: [100, 100],
          axes: [
            { paramId: 'ParamTiltX', keys: [10, 0, 20] },
            { paramId: 'UnknownParam', keys: [0, 1] },
          ],
          keyforms: [
            [0, 0, 0, 1, 1],
            [0, 0, 10, 1, 1],
          ],
        },
      ],
      meshes: [base.meshes[0]!],
    }
    const { issues } = validateModelSpec(bad)
    expect(issues.some(i => i.message.includes('strictly ascending'))).toBe(true)
    expect(issues.some(i => i.message.toLowerCase().includes('unknown parameter'))).toBe(true)
    expect(issues.some(i => i.path.includes('keyforms'))).toBe(true)
  })

  it('validates custom mesh vertex/uv/index bounds, masks, and hitAreas', () => {
    const base = createSampleModel()
    const bad: Live2DModelSpec = {
      ...base,
      meshes: [
        {
          id: 'BadMesh',
          textureIndex: 9,
          vertices: [0, 0, 10, 0, 10, 10],
          uvs: [0, 0, 1, 0],
          indices: [0, 1, 99],
          maskIds: ['MissingMask'],
        },
      ],
      hitAreas: [{ id: 'HitBad', name: 'Bad', meshIds: ['MissingMesh'] }],
    }
    const { issues } = validateModelSpec(bad)
    expect(issues.some(i => i.path.includes('textureIndex'))).toBe(true)
    expect(issues.some(i => i.path.includes('uvs'))).toBe(true)
    expect(issues.some(i => i.path.includes('indices'))).toBe(true)
    expect(issues.some(i => i.path.includes('maskIds'))).toBe(true)
    expect(issues.some(i => i.path.includes('hitAreas'))).toBe(true)
  })

  it('resolves modular split-package manifests and validates symmetry references', async () => {
    const base = createSampleModel()
    const manifest: Live2DModelManifest = {
      schema: 4,
      id: base.id,
      version: base.version,
      canvasWidth: base.canvasWidth,
      canvasHeight: base.canvasHeight,
      textures: base.textures,
      geometryFile: 'geometry.json',
      poseFile: 'pose.pose3.json',
      expressionsFile: 'expressions.json',
      symmetry: {
        negateParams: ['ParamTiltX'],
        swapParams: [['ParamEyeOpenL', 'ParamEyeOpenR']],
        swapParts: [['PartPoseA', 'PartPoseB']],
      },
    }
    const files: Record<string, unknown> = {
      'geometry.json': {
        parameters: base.parameters,
        parts: base.parts,
        deformers: base.deformers,
        meshes: base.meshes,
        hitAreas: base.hitAreas,
        groups: base.groups,
      },
      'pose.pose3.json': {
        Type: 'Live2D Pose',
        FadeInTime: 0.1,
        Groups: [[{ Id: 'PartPoseA' }, { Id: 'PartPoseB', Link: ['PartPoseBLink'] }]],
      },
      'expressions.json': {
        baseParts: { PartPoseA: 1, PartPoseB: 0 },
        defaultFadeInTime: 0.14,
        expressions: [
          {
            id: 'happy',
            parameters: [{ id: 'ParamMouthOpen', value: 0.5, blend: 'Overwrite' }],
            partOpacities: { PartPoseB: 1 },
          },
        ],
      },
    }
    const resolved = await resolveModelSpec(manifest, async f => files[f])
    expect(validateModelSpec(resolved).valid).toBe(true)
    expect(resolved.pose?.fadeInTime).toBe(0.1)
    expect(resolved.expressions?.[0]?.spec?.partOpacities).toEqual({ PartPoseA: 1, PartPoseB: 1 })
    expect(resolved.expressions?.[0]?.spec?.fadeInTime).toBe(0.14)

    const badSym = validateModelSpec({
      ...resolved,
      symmetry: { negateParams: ['MissingParam'], swapParts: [['PartPoseA', 'MissingPart']] },
    })
    expect(badSym.valid).toBe(false)
    expect(badSym.issues.some(i => i.path === 'symmetry.negateParams')).toBe(true)
    expect(badSym.issues.some(i => i.path === 'symmetry.swapParts')).toBe(true)
  })
})
