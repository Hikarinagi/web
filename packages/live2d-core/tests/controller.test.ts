import { describe, expect, it } from 'vitest'
import { Live2DController } from '../src/controller/controller.js'
import {
  computeDragDelta,
  computeLookTarget,
  HitAreaStreakTracker,
} from '../src/controller/interaction.js'
import { MOTION_PRIORITY } from '../src/schema/types.js'
import { createSampleExp3, createSampleModel, createSampleMotion3 } from './fixtures/sampleModel.js'

describe('Live2DController 11-step Cubism pipeline', () => {
  it('stacks Expression over Motion, skips EyeBlink when Motion drives EyeBlink, and applies overrides', () => {
    const controller = new Live2DController()
    controller.setModel(createSampleModel())

    controller.registerMotion3(
      'idle_0',
      {
        Version: 3,
        Meta: { Duration: 2, Loop: true, FadeInTime: 0.4, FadeOutTime: 0.4 },
        Curves: [{ Target: 'Parameter', Id: 'ParamTiltX', Segments: [0, 0, 0, 2, 0] }],
      },
      { group: 'Idle', loop: true },
    )
    controller.registerMotion3('act_blink', {
      Version: 3,
      Meta: { Duration: 1, FadeInTime: 0, FadeOutTime: 0.2 },
      Curves: [
        { Target: 'Parameter', Id: 'ParamTiltX', Segments: [0, 10, 0, 1, 10] },
        { Target: 'Model', Id: 'EyeBlink', Segments: [0, 0.4, 0, 1, 0.4] },
      ],
    })
    controller.registerExp3('smile', createSampleExp3())

    controller.playMotion('act_blink', { priority: MOTION_PRIORITY.NORMAL })
    controller.setExpression('smile', 0)

    controller.step(0.02)

    expect(controller.getParam('ParamTiltX')).toBeGreaterThan(16)
    expect(controller.getParam('ParamTiltX')).toBeLessThan(21)

    expect(controller.getParam('ParamEyeOpenL')).toBeCloseTo(0.2, 3)

    expect(controller.getParam('ParamEyeOpenR')).toBeCloseTo(0.4, 3)

    expect(controller.getParam('ParamMouthOpen')).toBeCloseTo(0.7, 3)

    controller.setParamOverride('ParamRollZ', 25)
    controller.step(0.02)
    expect(controller.getParam('ParamRollZ')).toBe(25)
    controller.setParamOverride('ParamRollZ', null)
  })

  it('auto-resumes Idle group smoothly after Action ends and updates geometry & Physics3', () => {
    const controller = new Live2DController()
    controller.setModel(createSampleModel())

    controller.registerMotion3(
      'idle_main',
      {
        Version: 3,
        Meta: { Duration: 2, Loop: true, FadeInTime: 0.4, FadeOutTime: 0.4 },
        Curves: [{ Target: 'Parameter', Id: 'ParamTiltX', Segments: [0, 0, 0, 2, 0] }],
      },
      { group: 'Idle', loop: true },
    )
    controller.registerMotion3('poke', createSampleMotion3())

    controller.playMotion('poke', { priority: MOTION_PRIORITY.NORMAL })
    expect(controller.motions.getActiveMotionId()).toBe('poke')

    let maxStrand = 0
    for (let i = 0; i < 80; i++) {
      controller.step(0.04)
      maxStrand = Math.max(maxStrand, Math.abs(controller.getParam('ParamStrandA')))
    }

    expect(controller.motions.getActiveMotionId()).toBe('idle_main')
    expect(maxStrand).toBeGreaterThan(0.02)

    controller.reset()
    expect(controller.getParam('ParamTiltX')).toBeCloseTo(0, 4)
    expect(controller.getExpression()).toBeNull()
    controller.dispose()
    expect(controller.getModel()).toBeNull()
  })

  it('handles pose switching, lookAt, lipSync, and theme lighting transitions', () => {
    const controller = new Live2DController({ lighting: 'light' })
    controller.setModel(createSampleModel())

    expect(controller.setPose('PartPoseB')).toBe(true)
    controller.setLookTarget(0.8, -0.4)
    controller.speakText('hello world')
    controller.setLighting('dark')

    for (let i = 0; i < 30; i++) {
      controller.step(0.03)
    }

    expect(controller.getPartOpacity('PartPoseB')).toBe(1)
    expect(controller.getPartOpacity('PartPoseBLink')).toBe(1)
    expect(controller.getPartOpacity('PartPoseA')).toBe(0)
    expect(controller.getLighting().brightness).toBeLessThan(0.95)
    expect(controller.getParam('ParamEyeBallX')).toBeGreaterThan(0.5)
  })

  it('restores EyeBlink and retired motion parameters cleanly after waking from a looping doze clip', () => {
    const controller = new Live2DController({ eyeBlink: { intervalSec: 99 } })
    controller.setModel(createSampleModel())

    controller.registerMotion3(
      'doze',
      {
        Version: 3,
        Meta: { Duration: 2, Loop: true, FadeInTime: 0.1, FadeOutTime: 0.2 },
        Curves: [
          { Target: 'Model', Id: 'EyeBlink', Segments: [0, 0, 0, 2, 0] },
          { Target: 'Parameter', Id: 'ParamRollZ', Segments: [0, -15, 0, 2, -15] },
        ],
      },
      { loop: true },
    )
    controller.registerMotion3('wakeUp', {
      Version: 3,
      Meta: { Duration: 0.8, Loop: false, FadeInTime: 0.1, FadeOutTime: 0.2 },
      Curves: [{ Target: 'Parameter', Id: 'ParamTiltX', Segments: [0, 0, 0, 0.4, 8, 0, 0.8, 0] }],
    })
    controller.registerExpression({
      id: 'doze',
      fadeInTime: 0.1,
      fadeOutTime: 0.2,
      parameters: [
        { id: 'ParamEyeOpenL', value: 0, blend: 'Multiply' },
        { id: 'ParamEyeOpenR', value: 0, blend: 'Multiply' },
      ],
    })
    controller.registerExpression({
      id: 'default',
      fadeInTime: 0.2,
      fadeOutTime: 0.2,
      parameters: [],
    })

    controller.setExpression('doze', 0.05)
    controller.playMotion('doze', { priority: MOTION_PRIORITY.NORMAL, loop: true, fadeIn: 0.05 })
    for (let i = 0; i < 15; i++) {
      controller.step(0.02)
    }
    expect(controller.getParam('ParamEyeOpenL')).toBeCloseTo(0, 3)
    expect(controller.getParam('ParamEyeOpenR')).toBeCloseTo(0, 3)
    expect(controller.getParam('ParamRollZ')).toBeCloseTo(-15, 2)

    controller.setExpression('default', 0.2)
    controller.playMotion('wakeUp', { priority: MOTION_PRIORITY.FORCE, fadeIn: 0.1 })
    for (let i = 0; i < 40; i++) {
      controller.step(0.02)
    }
    expect(controller.getParam('ParamEyeOpenL')).toBeGreaterThan(0.95)
    expect(controller.getParam('ParamEyeOpenR')).toBeGreaterThan(0.95)
    expect(Math.abs(controller.getParam('ParamRollZ'))).toBeLessThan(0.5)
  })

  it('evaluates smooth fadeOut at clip tail and ducks lookAt gradually via action weight', () => {
    const controller = new Live2DController({ eyeBlink: { intervalSec: 99 } })
    controller.setModel(createSampleModel())

    controller.registerMotion3('hold_tilt', {
      Version: 3,
      Meta: { Duration: 2.0, Loop: false, FadeInTime: 0.4, FadeOutTime: 0.5 },
      Curves: [{ Target: 'Parameter', Id: 'ParamTiltX', Segments: [0, 20, 0, 2.0, 20] }],
    })

    controller.setLookTarget(1, 0)
    for (let i = 0; i < 30; i++) controller.step(0.02)
    const preLook = controller.getParam('ParamTiltX')
    expect(preLook).toBeGreaterThan(5)

    controller.playMotion('hold_tilt', { priority: MOTION_PRIORITY.NORMAL })
    controller.step(0.02)
    expect(controller.motions.getActionWeight()).toBeLessThan(0.05)

    for (let i = 0; i < 30; i++) controller.step(0.02)
    expect(controller.motions.getActionWeight()).toBeCloseTo(1, 2)
    const midTilt = controller.getParam('ParamTiltX')
    expect(midTilt).toBeGreaterThan(18)

    for (let i = 0; i < 58; i++) controller.step(0.02)
    const tailWeight = controller.motions.getActionWeight()
    expect(tailWeight).toBeGreaterThan(0.05)
    expect(tailWeight).toBeLessThan(0.75)

    for (let i = 0; i < 20; i++) controller.step(0.02)
    expect(controller.motions.getActionWeight()).toBe(0)
  })
})

describe('Interaction utilities', () => {
  it('computes clamped look targets, drag deltas, and hitArea streaks', () => {
    const rect = { x: 100, y: 100, w: 200, h: 200 }
    const [cx, cy] = computeLookTarget(200, 172, rect, 400, 400)
    expect(cx).toBeCloseTo(0, 5)
    expect(cy).toBeCloseTo(0, 5)

    const [lx, ly] = computeLookTarget(900, 0, rect, 400, 400)
    expect(lx).toBeGreaterThan(0.8)
    expect(lx).toBeLessThanOrEqual(1)
    expect(ly).toBeGreaterThan(0.3)
    expect(ly).toBeLessThanOrEqual(1)

    const [dx, dy] = computeDragDelta(100, 200, 200, 200, 100)
    expect(dx).toBe(1)
    expect(dy).toBe(0)

    const streak = new HitAreaStreakTracker(1000)
    expect(streak.record('Top', 100)).toBe(1)
    expect(streak.record('Top', 500)).toBe(2)
    expect(streak.record('Core', 600)).toBe(1)
    expect(streak.record('Core', 2000)).toBe(1)
  })
})
