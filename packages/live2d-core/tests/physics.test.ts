import { describe, expect, it } from 'vitest'
import { Live2DModel } from '../src/model/live2dModel.js'
import { Physics3Engine } from '../src/physics/physics3.js'
import { createSampleModel } from './fixtures/sampleModel.js'

describe('Physics3Engine generic multi-particle solver', () => {
  it('propagates arbitrary input parameters through multi-particle pendulum outputs', () => {
    const spec = createSampleModel()
    const model = new Live2DModel(spec)
    const engine = new Physics3Engine()
    engine.configure(spec.physics, model)

    expect(Math.abs(model.params.getById('ParamStrandA'))).toBeLessThan(1e-3)
    expect(Math.abs(model.params.getById('ParamStrandTip'))).toBeLessThan(1e-3)

    model.params.setById('ParamTiltX', 30, 1)
    model.params.setById('ParamRollZ', 20, 1)
    let peakA = 0
    let peakTip = 0
    for (let i = 0; i < 40; i++) {
      engine.update(model, 1 / 60)
      peakA = Math.max(peakA, Math.abs(model.params.getById('ParamStrandA')))
      peakTip = Math.max(peakTip, Math.abs(model.params.getById('ParamStrandTip')))
    }
    expect(peakA).toBeGreaterThan(0.05)
    expect(peakTip).toBeGreaterThan(0.05)
    expect(Number.isFinite(model.params.getById('ParamStrandA'))).toBe(true)

    model.params.setById('ParamTiltX', 0, 1)
    model.params.setById('ParamRollZ', 0, 1)
    for (let i = 0; i < 240; i++) {
      engine.update(model, 1 / 60)
    }
    expect(Math.abs(model.params.getById('ParamStrandA'))).toBeLessThan(0.05)
  })

  it('supports interactive impulses, drag targets, external wind, and stabilize()', () => {
    const spec = createSampleModel()
    const model = new Live2DModel(spec)
    const engine = new Physics3Engine()
    engine.configure(spec.physics, model)

    engine.injectImpulse('PhysicsStrandA', 2.5, 0)
    let peakImpulse = 0
    for (let i = 0; i < 20; i++) {
      engine.update(model, 1 / 60)
      peakImpulse = Math.max(peakImpulse, Math.abs(model.params.getById('ParamStrandA')))
    }
    expect(peakImpulse).toBeGreaterThan(0.05)

    engine.stabilize(model)
    expect(Math.abs(model.params.getById('ParamStrandA'))).toBeLessThan(0.02)

    engine.setDragTarget('PhysicsStrandA', 1.2, 0)
    for (let i = 0; i < 30; i++) {
      engine.update(model, 1 / 60)
    }
    const draggedVal = model.params.getById('ParamStrandA')
    expect(Math.abs(draggedVal)).toBeGreaterThan(0.05)
    engine.clearDragTarget('PhysicsStrandA')

    engine.stabilize(model)
    for (let i = 0; i < 60; i++) {
      engine.update(model, 1 / 60, { windX: 0.8, windY: 0 })
    }
    expect(Math.abs(model.params.getById('ParamStrandA'))).toBeGreaterThan(0.05)
  })

  it('honors Reflect flag on Physics3 outputs', () => {
    const spec = createSampleModel()
    const baseRig = spec.physics!.PhysicsSettings[0]!
    const reflectedPhysics = {
      ...spec.physics!,
      PhysicsSettings: [
        {
          ...baseRig,
          Output: [
            baseRig.Output[0]!,
            {
              ...baseRig.Output[0]!,
              Destination: { Target: 'Parameter', Id: 'ParamStrandTip' },
              Reflect: true,
            },
          ],
        },
      ],
    }

    const model = new Live2DModel(spec)
    const engine = new Physics3Engine()
    engine.configure(reflectedPhysics, model)

    model.params.setById('ParamTiltX', 30, 1)
    for (let i = 0; i < 15; i++) {
      engine.update(model, 1 / 60)
    }
    const a = model.params.getById('ParamStrandA')
    const b = model.params.getById('ParamStrandTip')
    expect(Math.abs(a)).toBeGreaterThan(0.02)
    expect(b).toBeCloseTo(-a, 4)
  })

  it('produces sustained gravity drape on static tilt and propagates chained sub-rigs', () => {
    const spec = createSampleModel()
    const baseRig = spec.physics!.PhysicsSettings[0]!
    const chainedPhysics = {
      ...spec.physics!,
      PhysicsSettings: [
        baseRig,
        {
          ...baseRig,
          Id: 'PhysicsChainChild',
          Input: [
            {
              Source: { Target: 'Parameter', Id: 'ParamStrandA' },
              Weight: 100,
              Type: 'Angle' as const,
            },
          ],
          Output: [
            {
              Destination: { Target: 'Parameter', Id: 'ParamStrandTip' },
              VertexIndex: 1,
              Scale: 10,
              Weight: 100,
              Type: 'Angle' as const,
            },
          ],
        },
      ],
    }

    const model = new Live2DModel(spec)
    const engine = new Physics3Engine()
    engine.configure(chainedPhysics, model)

    model.params.setById('ParamRollZ', 30, 1)
    engine.stabilize(model)
    const drapeA = model.params.getById('ParamStrandA')
    const drapeChild = model.params.getById('ParamStrandTip')
    expect(Math.abs(drapeA)).toBeGreaterThan(0.1)
    expect(Math.abs(drapeChild)).toBeGreaterThan(0.05)

    for (let i = 0; i < 60; i++) {
      engine.update(model, 1 / 60)
    }
    expect(Math.abs(model.params.getById('ParamStrandA'))).toBeGreaterThan(0.1)
  })

  it('deflects pendulum strands cleanly around circle and capsule colliders and respects rigIds scoping', () => {
    const spec = createSampleModel()
    const modelA = new Live2DModel(spec)
    const modelB = new Live2DModel(spec)

    const engineFree = new Physics3Engine()
    engineFree.configure(spec.physics, modelA)

    const engineBlocked = new Physics3Engine()
    engineBlocked.configure(
      {
        ...spec.physics!,
        Colliders: [
          {
            id: 'ShoulderCircle',
            kind: 'circle',
            x: 3.5,
            y: 5,
            radius: 3.5,
            rigIds: ['PhysicsStrandA'],
          },
          {
            id: 'TorsoCapsule',
            kind: 'capsule',
            x: 2.5,
            y: 6,
            x2: 5,
            y2: 12,
            radius: 3.0,
          },
        ],
      },
      modelB,
    )

    for (let i = 0; i < 60; i++) {
      engineFree.update(modelA, 1 / 60, { windX: 1.5, windY: 0 })
      engineBlocked.update(modelB, 1 / 60, { windX: 1.5, windY: 0 })
    }

    const freeVal = modelA.params.getById('ParamStrandA')
    const blockedVal = modelB.params.getById('ParamStrandA')
    expect(freeVal).toBeLessThan(-0.1)
    expect(blockedVal).toBeGreaterThan(freeVal)
    expect(Number.isFinite(blockedVal)).toBe(true)

    engineBlocked.setColliders([
      { id: 'OtherRigOnly', kind: 'circle', x: 0, y: 5, radius: 4, rigIds: ['UnrelatedRig'] },
    ])
    expect(engineBlocked.getColliders()).toHaveLength(1)
  })
})
