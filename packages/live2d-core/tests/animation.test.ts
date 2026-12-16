import { describe, expect, it } from 'vitest'
import { ExpressionManager } from '../src/animation/expression.js'
import { LipSyncDriver, analyzeAudioPcm, analyzeAudioSpectrum } from '../src/animation/lipSync.js'
import { parseExp3, parseMotion3, parsePose3, sampleSegments } from '../src/animation/motion3.js'
import { MotionQueueManager } from '../src/animation/motionQueue.js'
import { BreathEffect } from '../src/effect/breath.js'
import { EyeBlinkEffect } from '../src/effect/eyeBlink.js'
import { LookAtEffect } from '../src/effect/lookAt.js'
import { PoseController } from '../src/effect/pose.js'
import { Live2DModel } from '../src/model/live2dModel.js'
import { MOTION_PRIORITY } from '../src/schema/types.js'
import { createSampleExp3, createSampleModel, createSampleMotion3 } from './fixtures/sampleModel.js'

describe('Cubism motion3 / exp3 / pose3 parsing & curve evaluation', () => {
  it('evaluates linear, restricted/unrestricted bezier, stepped, and inverseStepped segments', () => {
    const clip = parseMotion3(
      {
        Version: 3,
        Meta: { Duration: 4, Fps: 30, AreBeziersRestricted: false },
        Curves: [
          {
            Target: 'Parameter',
            Id: 'ParamTiltX',

            Segments: [0, 0, 0, 1, 10, 2, 2, 20, 3, 3, 30, 1, 3.1, 30, 3.9, 0, 4, 0],
          },
        ],
      },
      'all-segments',
    )

    const segs = clip.tracks[0]!.segments
    expect(segs.map(s => s.kind)).toEqual(['linear', 'stepped', 'inverseStepped', 'bezier'])
    expect(sampleSegments(segs, 0.5)).toBeCloseTo(5, 4)
    expect(sampleSegments(segs, 1.5)).toBeCloseTo(10, 4)
    expect(sampleSegments(segs, 2.5)).toBeCloseTo(30, 4)

    expect(sampleSegments(segs, 3.5)).toBeCloseTo(15, 2)
    expect(sampleSegments(segs, 4.0)).toBeCloseTo(0, 4)
  })

  it('parses UserData events, per-curve FadeInTime, exp3, and pose3', () => {
    const clip = parseMotion3(createSampleMotion3(), 'sample')
    expect(clip.duration).toBe(2)
    expect(clip.events).toEqual([
      { time: 0.5, value: 'MidBeat' },
      { time: 1.5, value: 'LateBeat' },
    ])
    expect(clip.tracks[1]?.fadeIn).toBe(0.2)

    const exp = parseExp3(createSampleExp3(), 'happy')
    expect(exp.id).toBe('happy')
    expect(exp.parameters).toHaveLength(3)
    expect(exp.parameters[1]).toEqual({ id: 'ParamEyeOpenL', value: 0.5, blend: 'Multiply' })

    const pose = parsePose3({
      Type: 'Live2D Pose',
      FadeInTime: 0.5,
      Groups: [[{ Id: 'PartPoseA' }, { Id: 'PartPoseB', Link: ['PartPoseBLink'] }]],
    })
    expect(pose.fadeInTime).toBe(0.5)
    expect(pose.groups[0]?.[1]?.link).toEqual(['PartPoseBLink'])
  })
})

describe('MotionQueueManager', () => {
  it('enforces priority rules and fires UserData events exactly once per pass', () => {
    const model = new Live2DModel(createSampleModel())
    const mgr = new MotionQueueManager()
    const clip = parseMotion3(createSampleMotion3(), 'act')
    const events: string[] = []

    expect(
      mgr.start(clip, { priority: MOTION_PRIORITY.NORMAL, onEvent: v => events.push(v) }),
    ).toBe(true)

    expect(mgr.start(clip, { priority: MOTION_PRIORITY.IDLE })).toBe(false)

    for (let i = 0; i < 45; i++) {
      model.loadParameters()
      mgr.update(model, 0.05)
      model.saveParameters()
    }
    expect(events).toEqual(['MidBeat', 'LateBeat'])
    expect(mgr.isFinished()).toBe(true)
  })

  it('fades in frame-rate independently (30fps vs 120fps) and never snaps back at pose hold end', () => {
    const runAtFps = (fps: number): number[] => {
      const model = new Live2DModel(createSampleModel())
      const mgr = new MotionQueueManager()
      model.params.setById('ParamTiltX', -20, 1)
      model.saveParameters()

      const clip = parseMotion3(
        {
          Version: 3,
          Meta: { Duration: 1.0, Fps: 30, FadeInTime: 0.4, FadeOutTime: 0.4 },
          Curves: [{ Target: 'Parameter', Id: 'ParamTiltX', Segments: [0, 20, 0, 1.0, 20] }],
        },
        'hold',
      )
      mgr.start(clip, { priority: MOTION_PRIORITY.NORMAL })

      const dt = 1 / fps
      const samples: number[] = []

      const stepsHalf = Math.round(0.2 * fps)
      for (let i = 0; i < stepsHalf; i++) {
        model.loadParameters()
        mgr.update(model, dt)
        model.saveParameters()
      }
      samples.push(model.params.getById('ParamTiltX'))

      const stepsEnd = Math.round(0.75 * fps)
      for (let i = 0; i < stepsEnd; i++) {
        model.loadParameters()
        mgr.update(model, dt)
        model.saveParameters()
      }
      samples.push(model.params.getById('ParamTiltX'))
      return samples
    }

    const [mid30, end30] = runAtFps(30)
    const [mid120, end120] = runAtFps(120)

    expect(mid30).toBeCloseTo(0, 2)
    expect(mid120).toBeCloseTo(0, 2)
    expect(Math.abs(mid30! - mid120!)).toBeLessThan(1e-2)
    expect(end30).toBeCloseTo(20, 3)
    expect(end120).toBeCloseTo(20, 3)
  })

  it('crossfades smoothly from Action to Idle with zero snap-back', () => {
    const model = new Live2DModel(createSampleModel())
    const mgr = new MotionQueueManager()
    const act = parseMotion3(
      {
        Version: 3,
        Meta: { Duration: 0.5, FadeInTime: 0, FadeOutTime: 0.3 },
        Curves: [{ Target: 'Parameter', Id: 'ParamTiltX', Segments: [0, 24, 0, 0.5, 24] }],
      },
      'act',
    )
    const idle = parseMotion3(
      {
        Version: 3,
        Meta: { Duration: 2.0, Loop: true, FadeInTime: 0.5, FadeOutTime: 0.3 },
        Curves: [{ Target: 'Parameter', Id: 'ParamTiltX', Segments: [0, 0, 0, 2.0, 0] }],
      },
      'idle',
      { group: 'Idle', loop: true },
    )
    mgr.register(idle)
    mgr.start(act, { priority: MOTION_PRIORITY.NORMAL })

    let prev = 24
    for (let i = 0; i < 40; i++) {
      model.loadParameters()
      if (mgr.isFinished()) mgr.startGroup('Idle', { priority: MOTION_PRIORITY.IDLE })
      mgr.update(model, 0.025)
      model.saveParameters()
      const cur = model.params.getById('ParamTiltX')
      expect(Math.abs(cur - prev)).toBeLessThan(3.0)
      prev = cur
    }
    expect(model.params.getById('ParamTiltX')).toBeCloseTo(0, 2)
  })

  it('applies Model/EyeBlink, Model/LipSync, and PartOpacity curves', () => {
    const model = new Live2DModel(createSampleModel())
    const mgr = new MotionQueueManager()
    const clip = parseMotion3(
      {
        Version: 3,
        Meta: { Duration: 1, FadeInTime: 0, FadeOutTime: 0 },
        Curves: [
          { Target: 'Model', Id: 'EyeBlink', Segments: [0, 0.25, 0, 1, 0.25] },
          { Target: 'Model', Id: 'LipSync', Segments: [0, 0.6, 0, 1, 0.6] },
          { Target: 'PartOpacity', Id: 'PartPoseB', Segments: [0, 1, 0, 1, 1] },
        ],
      },
      'effects',
    )
    mgr.start(clip)
    const res = mgr.update(model, 0.05)
    expect(res.updatedEyeBlink).toBe(true)
    expect(res.updatedLipSync).toBe(true)
    expect(res.partOpacityTriggers.get('PartPoseB')).toBe(1)
    expect(model.params.getById('ParamEyeOpenL')).toBeCloseTo(0.25, 4)
    expect(model.params.getById('ParamEyeOpenR')).toBeCloseTo(0.25, 4)
    expect(model.params.getById('ParamMouthOpen')).toBeCloseTo(0.6, 4)
  })

  it('drops PartOpacity triggers on interrupted entries so PoseController never double-exposes arms', () => {
    const spec = createSampleModel()
    const model = new Live2DModel(spec)
    const pose = new PoseController()
    pose.configure(spec.pose, model)
    const mgr = new MotionQueueManager()

    const clipA = parseMotion3(
      {
        Version: 3,
        Meta: { Duration: 2.0, FadeInTime: 0.4, FadeOutTime: 0.4 },
        Curves: [{ Target: 'PartOpacity', Id: 'PartPoseA', Segments: [0, 1, 0, 2.0, 1] }],
      },
      'poseA',
    )
    const clipB = parseMotion3(
      {
        Version: 3,
        Meta: { Duration: 2.0, FadeInTime: 0.4, FadeOutTime: 0.4 },
        Curves: [{ Target: 'PartOpacity', Id: 'PartPoseB', Segments: [0, 1, 0, 2.0, 1] }],
      },
      'poseB',
    )

    mgr.start(clipA, { priority: MOTION_PRIORITY.NORMAL })
    const resA = mgr.update(model, 0.1)
    pose.update(model, 0.1, resA.partOpacityTriggers)
    expect(model.parts.getById('PartPoseA')).toBe(1)
    expect(model.parts.getById('PartPoseB')).toBe(0)

    mgr.start(clipB, { priority: MOTION_PRIORITY.NORMAL })
    const resB = mgr.update(model, 0.05)
    expect(resB.partOpacityTriggers.has('PartPoseA')).toBe(false)
    expect(resB.partOpacityTriggers.get('PartPoseB')).toBe(1)

    for (let i = 0; i < 30; i++) {
      const r = mgr.update(model, 0.02)
      pose.update(model, 0.02, r.partOpacityTriggers)
    }
    expect(model.parts.getById('PartPoseA')).toBe(0)
    expect(model.parts.getById('PartPoseB')).toBe(1)
  })

  it('blends multi-layer override and additive clips without interrupting base layer or accumulating deltas', () => {
    const model = new Live2DModel(createSampleModel())
    const mgr = new MotionQueueManager()

    const baseClip = parseMotion3(
      {
        Version: 3,
        Meta: { Duration: 2.0, Loop: true, FadeInTime: 0, FadeOutTime: 0 },
        Curves: [{ Target: 'Parameter', Id: 'ParamTiltX', Segments: [0, 10, 0, 2.0, 10] }],
      },
      'baseIdle',
      { loop: true },
    )
    const addClip = parseMotion3(
      {
        Version: 3,
        Meta: { Duration: 0.6, FadeInTime: 0.1, FadeOutTime: 0.1 },
        Curves: [
          { Target: 'Parameter', Id: 'ParamTiltX', Segments: [0, 6, 0, 0.6, 6] },
          { Target: 'Parameter', Id: 'ParamRollZ', Segments: [0, 8, 0, 0.6, 8] },
        ],
      },
      'headAccent',
    )
    const overrideClip = parseMotion3(
      {
        Version: 3,
        Meta: { Duration: 0.4, FadeInTime: 0, FadeOutTime: 0 },
        Curves: [{ Target: 'Parameter', Id: 'ParamTiltY', Segments: [0, -12, 0, 0.4, -12] }],
      },
      'upperOverride',
    )

    mgr.start(baseClip, { priority: MOTION_PRIORITY.IDLE, layer: 0 })
    mgr.start(addClip, {
      priority: MOTION_PRIORITY.NORMAL,
      layer: 1,
      blendMode: 'additive',
    })
    mgr.start(overrideClip, {
      priority: MOTION_PRIORITY.NORMAL,
      layer: 2,
      blendMode: 'override',
    })

    for (let i = 0; i < 6; i++) {
      model.loadParameters()
      mgr.update(model, 0.05, () => model.saveParameters())
    }
    expect(mgr.getActiveMotionId(0)).toBe('baseIdle')
    expect(model.params.getById('ParamTiltX')).toBeCloseTo(16, 2)
    expect(model.params.getById('ParamRollZ')).toBeCloseTo(8, 2)
    expect(model.params.getById('ParamTiltY')).toBeCloseTo(-12, 2)

    for (let i = 0; i < 12; i++) {
      model.loadParameters()
      mgr.update(model, 0.05, () => model.saveParameters())
    }
    expect(mgr.isFinished(1)).toBe(true)
    expect(mgr.isFinished(0)).toBe(false)
    expect(model.params.getById('ParamTiltX')).toBeCloseTo(10, 2)
    expect(model.params.getById('ParamRollZ')).toBeCloseTo(0, 2)
  })
})

describe('ExpressionManager', () => {
  it('applies Add, Multiply, Overwrite and crossfades A -> B without mid-fade neutral dip', () => {
    const model = new Live2DModel(createSampleModel())
    const expMgr = new ExpressionManager()
    expMgr.register(parseExp3(createSampleExp3(), 'expA'))
    expMgr.register({
      id: 'expB',
      fadeInTime: 0.4,
      fadeOutTime: 0.4,
      parameters: [
        { id: 'ParamTiltX', value: 8, blend: 'Add' },
        { id: 'ParamMouthOpen', value: 0.9, blend: 'Overwrite' },
      ],
    })

    model.params.setById('ParamTiltX', 10, 1)
    model.params.setById('ParamEyeOpenL', 1.0, 1)
    model.params.setById('ParamMouthOpen', 0.1, 1)
    model.saveParameters()

    expMgr.setExpression('expA', 0)
    model.loadParameters()
    expMgr.update(model, 0.016)
    expect(model.params.getById('ParamTiltX')).toBeCloseTo(18, 4)
    expect(model.params.getById('ParamEyeOpenL')).toBeCloseTo(0.5, 4)
    expect(model.params.getById('ParamMouthOpen')).toBeCloseTo(0.7, 4)

    expMgr.setExpression('expB', 0.4)
    for (let i = 0; i < 16; i++) {
      model.loadParameters()
      expMgr.update(model, 0.025)
      expect(model.params.getById('ParamTiltX')).toBeCloseTo(18, 2)
    }
    expect(model.params.getById('ParamMouthOpen')).toBeCloseTo(0.9, 3)

    expMgr.register({
      id: 'expPart',
      fadeInTime: 0,
      fadeOutTime: 0.8,
      parameters: [{ id: 'ParamTiltX', value: 10, blend: 'Add' }],
      partOpacities: { PartPoseB: 1 },
    })
    expMgr.setExpression('expPart', 0)
    model.loadParameters()
    expMgr.update(model, 0.016)
    expect(model.params.getById('ParamTiltX')).toBeCloseTo(20, 3)
    expect(model.parts.getById('PartPoseB')).toBeCloseTo(1, 3)

    expMgr.setExpression('expB', 0.4)
    model.loadParameters()
    expMgr.update(model, 0.1)
    model.loadParameters()
    expMgr.update(model, 0.1)
    expect(model.parts.getById('PartPoseB')).toBeCloseTo(0.5, 3)

    for (let i = 0; i < 10; i++) {
      model.loadParameters()
      expMgr.update(model, 0.03)
    }
    expMgr.clearExpression(0.2)
    model.loadParameters()
    expMgr.update(model, 0.01)
    expect(model.params.getById('ParamTiltX')).toBeGreaterThan(17.5)

    for (let i = 0; i < 12; i++) {
      model.loadParameters()
      expMgr.update(model, 0.025)
    }
    expect(model.params.getById('ParamTiltX')).toBeCloseTo(10, 2)
    expect(expMgr.getCurrentId()).toBeNull()
  })
})

describe('PoseController, EyeBlink, Breath, LookAt, LipSync', () => {
  it('enforces exact Cubism anti-bleed invariant (1 - outA)*(1 - inA) <= 0.15 and propagates Link', () => {
    const spec = createSampleModel()
    const model = new Live2DModel(spec)
    const pose = new PoseController()
    pose.configure(spec.pose, model)

    expect(model.parts.getById('PartPoseA')).toBe(1)
    expect(model.parts.getById('PartPoseB')).toBe(0)
    expect(model.parts.getById('PartPoseBLink')).toBe(0)

    pose.setPose('PartPoseB')
    for (let i = 0; i < 30; i++) {
      pose.update(model, 0.02)
      const outA = model.parts.getById('PartPoseA')
      const inA = model.parts.getById('PartPoseB')
      const linkA = model.parts.getById('PartPoseBLink')
      expect(linkA).toBeCloseTo(inA, 5)

      expect((1 - outA) * (1 - inA)).toBeLessThanOrEqual(0.15 + 1e-4)
    }
    expect(model.parts.getById('PartPoseA')).toBe(0)
    expect(model.parts.getById('PartPoseB')).toBe(1)
    expect(model.parts.getById('PartPoseBLink')).toBe(1)

    const triggers = new Map<string, number>([
      ['PartPoseA', 0.2],
      ['PartPoseB', 0.9],
    ])
    pose.update(model, 0.02, triggers)
    expect(model.parts.getById('PartPoseB')).toBe(1)

    const paramLinkedSpec = {
      ...spec,
      parameters: [
        ...spec.parameters,
        { id: 'PartPoseA', min: 0, max: 1, defaultValue: 0 },
        { id: 'PartPoseB', min: 0, max: 1, defaultValue: 0 },
      ],
    }
    const paramLinkedModel = new Live2DModel(paramLinkedSpec)
    const paramLinkedPose = new PoseController()
    paramLinkedPose.configure(paramLinkedSpec.pose, paramLinkedModel)
    expect(paramLinkedModel.params.getById('PartPoseA')).toBe(1)
    expect(paramLinkedModel.params.getById('PartPoseB')).toBe(0)
    paramLinkedPose.update(paramLinkedModel, 0.1, new Map([['PartPoseB', 1]]))
    expect(paramLinkedModel.params.getById('PartPoseB')).toBeCloseTo(
      paramLinkedModel.parts.getById('PartPoseB'),
      5,
    )
    expect(paramLinkedModel.params.getById('PartPoseA')).toBeCloseTo(
      paramLinkedModel.parts.getById('PartPoseA'),
      5,
    )
  })

  it('skips EyeBlink when motion drives EyeBlink, and drives EyeBlink group otherwise', () => {
    const model = new Live2DModel(createSampleModel())
    const blink = new EyeBlinkEffect({
      intervalSec: 0.05,
      closeSec: 0.05,
      holdSec: 0.05,
      openSec: 0.05,
    })

    model.params.setById('ParamEyeOpenL', 0.8, 1)
    blink.update(model, 0.1, true)
    expect(model.params.getById('ParamEyeOpenL')).toBeCloseTo(0.8, 5)

    blink.trigger()
    let minEye = 1
    for (let i = 0; i < 15; i++) {
      model.params.setById('ParamEyeOpenL', 1, 1)
      model.params.setById('ParamEyeOpenR', 1, 1)
      blink.update(model, 0.02, false)
      minEye = Math.min(minEye, model.params.getById('ParamEyeOpenL'))
    }
    expect(minEye).toBeLessThan(0.2)
  })

  it('modulates Breath, converges LookAt, and drives LipSync group', () => {
    const spec = createSampleModel()
    const model = new Live2DModel(spec)
    const breath = new BreathEffect()
    breath.setChannels(spec.breath)
    const look = new LookAtEffect()
    look.setBinding(spec.lookAt)
    const lip = new LipSyncDriver()

    look.setTarget(1, -0.5)
    for (let i = 0; i < 40; i++) {
      model.params.reset()
      look.update(model, 0.03)
    }
    expect(model.params.getById('ParamTiltX')).toBeGreaterThan(18)
    expect(model.params.getById('ParamEyeBallX')).toBeGreaterThan(0.8)

    model.params.reset()
    breath.update(model, 0.8)
    expect(model.params.getById('ParamBreath')).toBeGreaterThan(0)

    lip.setAudioLevel(0.8, 'A')
    model.params.reset()
    lip.update(model, 0.05)
    expect(model.params.getById('ParamMouthOpen')).toBeGreaterThan(0.2)
  })

  it('lets speech take the mouth over from an expression that holds it open', () => {
    const model = new Live2DModel(createSampleModel())
    const lip = new LipSyncDriver()
    lip.speakText('你好世界。你好')
    const trace: number[] = []
    for (let i = 0; i < 200; i++) {
      model.params.reset()
      model.params.setById('ParamMouthOpen', 1)
      lip.update(model, 0.01)
      trace.push(model.params.getById('ParamMouthOpen'))
    }
    expect(Math.max(...trace.slice(15, 48))).toBeLessThan(0.9)
    expect(Math.min(...trace.slice(55, 74))).toBeLessThan(0.05)
    expect(Math.min(...trace.slice(150))).toBeGreaterThan(0.99)
  })
  it('classifies real vowel formants from PCM/spectrum audio and auto-polls attached AnalyserNode into LipSync/Form/Funnel groups', () => {
    const sampleRate = 48000
    const synthTone = (freqs: readonly [number, number][]): Float32Array => {
      const buf = new Float32Array(1024)
      for (let i = 0; i < buf.length; i++) {
        let s = 0
        for (const [hz, amp] of freqs) {
          s += Math.sin((2 * Math.PI * hz * i) / sampleRate) * amp
        }
        buf[i] = s
      }
      return buf
    }

    const resA = analyzeAudioPcm(
      synthTone([
        [740, 0.35],
        [1180, 0.25],
      ]),
      sampleRate,
    )
    const resI = analyzeAudioPcm(
      synthTone([
        [310, 0.18],
        [2400, 0.38],
      ]),
      sampleRate,
    )
    const resU = analyzeAudioPcm(
      synthTone([
        [330, 0.38],
        [860, 0.16],
      ]),
      sampleRate,
    )
    const resSilence = analyzeAudioPcm(new Float32Array(1024), sampleRate)

    expect(resA.vowel).toBe('A')
    expect(resA.openY).toBeGreaterThan(0.5)
    expect(resI.vowel).toBe('I')
    expect(resI.form).toBeGreaterThan(0.25)
    expect(resU.vowel).toBe('U')
    expect(resU.funnel).toBeGreaterThan(0.45)
    expect(resSilence.vowel).toBe('REST')
    expect(resSilence.level).toBe(0)

    const byteSpec = new Uint8Array(512)
    const binHz = sampleRate / 1024
    byteSpec[Math.round(330 / binHz)] = 240
    byteSpec[Math.round(860 / binHz)] = 110
    const specU = analyzeAudioSpectrum(byteSpec, sampleRate, 1024, 'byte', 0.9)
    expect(specU.vowel).toBe('U')

    const base = createSampleModel()
    const lipSpec = {
      ...base,
      parameters: [
        ...base.parameters,
        { id: 'ParamMouthForm', min: -1, max: 1, defaultValue: 0 },
        { id: 'ParamMouthFunnel', min: 0, max: 1, defaultValue: 0 },
      ],
      groups: [
        ...(base.groups ?? []),
        { target: 'Parameter' as const, name: 'LipSyncForm', ids: ['ParamMouthForm'] },
        { target: 'Parameter' as const, name: 'LipSyncFunnel', ids: ['ParamMouthFunnel'] },
      ],
    }
    const model = new Live2DModel(lipSpec)
    const lip = new LipSyncDriver()

    const mockAnalyser = {
      fftSize: 1024,
      frequencyBinCount: 512,
      context: { sampleRate },
      getByteTimeDomainData(out: Uint8Array) {
        for (let i = 0; i < out.length; i++) {
          out[i] = Math.round(128 + Math.sin(i * 0.25) * 60)
        }
      },
      getByteFrequencyData(out: Uint8Array) {
        out.fill(0)
        out[Math.round(330 / binHz)] = 235
        out[Math.round(860 / binHz)] = 105
      },
    } as unknown as AnalyserNode

    lip.attachAnalyser(mockAnalyser)
    for (let i = 0; i < 8; i++) {
      model.params.reset()
      lip.update(model, 0.03)
    }
    expect(lip.getLastVowel()).toBe('U')
    expect(model.params.getById('ParamMouthOpen')).toBeGreaterThan(0.15)
    expect(model.params.getById('ParamMouthForm')).toBeLessThan(-0.05)
    expect(model.params.getById('ParamMouthFunnel')).toBeGreaterThan(0.25)

    lip.detachAudio()
  })

  it('mirrors motion curves horizontally using model-declared symmetry and honors mirrorable:false', () => {
    const spec = createSampleModel()
    const model = new Live2DModel(spec)
    const queue = new MotionQueueManager()
    queue.setSymmetry({
      negateParams: ['ParamTiltX'],
      swapParams: [['ParamEyeOpenL', 'ParamEyeOpenR']],
      swapParts: [['PartPoseA', 'PartPoseB']],
    })

    const clip = parseMotion3(
      {
        Version: 3,
        Meta: { Duration: 1.0, Fps: 30, Loop: false, FadeInTime: 0, FadeOutTime: 0 },
        Curves: [
          { Target: 'Parameter', Id: 'ParamTiltX', Segments: [0, 20, 0, 1, 20] },
          { Target: 'Parameter', Id: 'ParamEyeOpenL', Segments: [0, 0.2, 0, 1, 0.2] },
          { Target: 'PartOpacity', Id: 'PartPoseA', Segments: [0, 1, 0, 1, 1] },
        ],
      },
      'tiltClip',
      { mirrorable: true },
    )
    const lockedClip = parseMotion3(
      {
        Version: 3,
        Meta: { Duration: 1.0, Fps: 30, Loop: false, FadeInTime: 0, FadeOutTime: 0 },
        Curves: [{ Target: 'Parameter', Id: 'ParamTiltX', Segments: [0, 15, 0, 1, 15] }],
      },
      'lockedPose',
      { mirrorable: false },
    )
    queue.register(clip)
    queue.register(lockedClip)

    model.params.reset()
    queue.start('tiltClip', { priority: MOTION_PRIORITY.FORCE, mirror: true, fadeIn: 0 })
    const res = queue.update(model, 0.05)
    expect(model.params.getById('ParamTiltX')).toBeCloseTo(-20, 3)
    expect(model.params.getById('ParamEyeOpenR')).toBeCloseTo(0.2, 3)
    expect(model.params.getById('ParamEyeOpenL')).toBeCloseTo(1, 3)
    expect(res.partOpacityTriggers.get('PartPoseB')).toBe(1)

    model.params.reset()
    queue.start('lockedPose', { priority: MOTION_PRIORITY.FORCE, mirror: true, fadeIn: 0 })
    queue.update(model, 0.05)
    expect(model.params.getById('ParamTiltX')).toBeCloseTo(15, 3)

    const baseSpec = createSampleModel()
    const inferredSpec = {
      ...baseSpec,
      parameters: [
        ...baseSpec.parameters,
        { id: 'ParamAngleZ', min: -30, max: 30, defaultValue: 0 },
      ],
    }
    const inferredModel = new Live2DModel(inferredSpec)
    const sideQueue = new MotionQueueManager()
    sideQueue.setSymmetry({ negateParams: ['ParamAngleZ'] })
    const leftLean = parseMotion3(
      {
        Version: 3,
        Meta: { Duration: 1.0, Fps: 30, Loop: false, FadeInTime: 0, FadeOutTime: 0 },
        Curves: [{ Target: 'Parameter', Id: 'ParamAngleZ', Segments: [0, -14, 0, 1, -14] }],
      },
      'leftLean',
    )
    const rightLean = parseMotion3(
      {
        Version: 3,
        Meta: { Duration: 1.0, Fps: 30, Loop: false, FadeInTime: 0, FadeOutTime: 0 },
        Curves: [{ Target: 'Parameter', Id: 'ParamAngleZ', Segments: [0, 16, 0, 1, 16] }],
      },
      'rightLean',
    )
    expect(leftLean.defaultSide).toBe('left')
    expect(rightLean.defaultSide).toBe('right')
    sideQueue.register(leftLean)
    sideQueue.register(rightLean)

    inferredModel.params.reset()
    sideQueue.start('leftLean', { priority: MOTION_PRIORITY.FORCE, side: 'right', fadeIn: 0 })
    sideQueue.update(inferredModel, 0.05)
    expect(inferredModel.params.getById('ParamAngleZ')).toBeCloseTo(14, 3)

    const signsA: number[] = []
    const signsB: number[] = []
    for (let i = 0; i < 4; i++) {
      inferredModel.params.reset()
      sideQueue.start('leftLean', { priority: MOTION_PRIORITY.FORCE, side: 'auto', fadeIn: 0 })
      sideQueue.update(inferredModel, 0.05)
      signsA.push(Math.sign(inferredModel.params.getById('ParamAngleZ')))

      inferredModel.params.reset()
      sideQueue.start('rightLean', { priority: MOTION_PRIORITY.FORCE, side: 'auto', fadeIn: 0 })
      sideQueue.update(inferredModel, 0.05)
      signsB.push(Math.sign(inferredModel.params.getById('ParamAngleZ')))
    }
    expect(signsA).toEqual([-1, 1, -1, 1])
    expect(signsB).toEqual([1, -1, 1, -1])
  })
})
