import { clamp, expDecay } from '../math/filters.js'
import type { Live2DModel } from '../model/live2dModel.js'
import {
  MOTION_PRIORITY,
  type ModelSymmetrySpec,
  type MotionBlendMode,
  type MotionClip,
  type MotionPriority,
  type MotionSide,
  type MotionTrack,
  type PlayMotionOptions,
} from '../schema/types.js'
import { sampleSegments } from './motion3.js'

export interface MotionUpdateResult {
  readonly updated: boolean
  readonly updatedEyeBlink: boolean
  readonly updatedLipSync: boolean
  readonly partOpacityTriggers: ReadonlyMap<string, number>
}

interface QueueEntry {
  readonly clip: MotionClip
  readonly priority: MotionPriority
  readonly layer: number
  readonly blendMode: MotionBlendMode
  readonly loop: boolean
  readonly speed: number
  readonly weight: number
  readonly fadeIn: number
  readonly fadeOut: number
  readonly mirror: boolean
  readonly onFinish?: () => void
  readonly onEvent?: (value: string) => void
  startTime: number
  endTime: number
  fadeInStartTime: number
  lastEventTime: number
  eventsInitialized: boolean
  finished: boolean
  started: boolean
  interrupted: boolean
  currentWeight: number
  baseSnapshot: Float32Array | null
}

function easeSine(t: number): number {
  const c = clamp(t, 0, 1)
  return 0.5 - 0.5 * Math.cos(c * Math.PI)
}

function evalFadeIn(now: number, fadeInStart: number, fadeInSec: number): number {
  return fadeInSec <= 0 ? 1 : easeSine((now - fadeInStart) / fadeInSec)
}

function evalFadeOut(now: number, endTime: number, fadeOutSec: number): number {
  return fadeOutSec <= 0 || endTime < 0 ? 1 : easeSine((endTime - now) / fadeOutSec)
}

export class MotionQueueManager {
  private readonly registry = new Map<string, MotionClip>()
  private readonly groups = new Map<string, MotionClip[]>()
  private readonly groupCursor = new Map<string, number>()
  private readonly partTriggers = new Map<string, number>()
  private readonly eyeParamsWritten = new Set<number>()
  private readonly lipParamsWritten = new Set<number>()
  private readonly drivenParams = new Set<number>()
  private readonly frameDrivenParams = new Set<number>()
  private readonly negateParams = new Set<string>()
  private readonly swapParams = new Map<string, string>()
  private readonly swapParts = new Map<string, string>()
  private readonly lastClipSide = new Map<string, MotionSide>()
  private lastPlayedSide: MotionSide | null = null
  private entries: QueueEntry[] = []
  private userTime = 0
  private currentPriority: MotionPriority = MOTION_PRIORITY.NONE

  setSymmetry(symmetry: ModelSymmetrySpec | undefined): void {
    this.negateParams.clear()
    this.swapParams.clear()
    this.swapParts.clear()
    if (!symmetry) return
    for (const id of symmetry.negateParams ?? []) {
      this.negateParams.add(id)
    }
    for (const [a, b] of symmetry.swapParams ?? []) {
      this.swapParams.set(a, b)
      this.swapParams.set(b, a)
    }
    for (const [a, b] of symmetry.swapParts ?? []) {
      this.swapParts.set(a, b)
      this.swapParts.set(b, a)
    }
  }

  register(clip: MotionClip): void {
    const existing = this.registry.get(clip.id)
    if (existing?.group) {
      const list = this.groups.get(existing.group)
      if (list) {
        const idx = list.indexOf(existing)
        if (idx >= 0) list.splice(idx, 1)
      }
    }
    this.registry.set(clip.id, clip)
    if (clip.group) {
      let list = this.groups.get(clip.group)
      if (!list) {
        list = []
        this.groups.set(clip.group, list)
      }
      list.push(clip)
    }
  }

  get(id: string): MotionClip | undefined {
    return this.registry.get(id)
  }

  getGroup(group: string): readonly MotionClip[] {
    return this.groups.get(group) ?? []
  }

  clear(): void {
    this.entries = []
    this.registry.clear()
    this.groups.clear()
    this.groupCursor.clear()
    this.drivenParams.clear()
    this.frameDrivenParams.clear()
    this.currentPriority = MOTION_PRIORITY.NONE
  }

  stopAll(): void {
    this.entries = []
    this.drivenParams.clear()
    this.frameDrivenParams.clear()
    this.currentPriority = MOTION_PRIORITY.NONE
  }

  stopLayer(layer: number): void {
    this.entries = this.entries.filter(e => e.layer !== layer)
    this.recomputePriority()
  }

  isFinished(layer?: number): boolean {
    if (layer === undefined) return this.entries.length === 0
    for (let i = 0; i < this.entries.length; i++) {
      if (this.entries[i]!.layer === layer) return false
    }
    return true
  }

  getCurrentPriority(layer?: number): MotionPriority {
    if (layer === undefined) return this.currentPriority
    let maxP: MotionPriority = MOTION_PRIORITY.NONE
    for (let i = 0; i < this.entries.length; i++) {
      const e = this.entries[i]!
      if (e.layer === layer && e.priority > maxP) maxP = e.priority
    }
    return maxP
  }

  getActiveMotionId(layer?: number): string | null {
    for (let i = this.entries.length - 1; i >= 0; i--) {
      const e = this.entries[i]!
      if (!e.finished && (layer === undefined || e.layer === layer)) return e.clip.id
    }
    return null
  }

  private recomputePriority(): void {
    let maxP: MotionPriority = MOTION_PRIORITY.NONE
    for (let i = 0; i < this.entries.length; i++) {
      const p = this.entries[i]!.priority
      if (p > maxP) maxP = p
    }
    this.currentPriority = maxP
  }

  getActionWeight(): number {
    let best = 0
    for (let i = 0; i < this.entries.length; i++) {
      const e = this.entries[i]!
      if (!e.finished && e.priority >= MOTION_PRIORITY.NORMAL && e.currentWeight > best) {
        best = e.currentWeight
      }
    }
    return best
  }

  start(idOrClip: string | MotionClip, options?: PlayMotionOptions): boolean {
    const clip = typeof idOrClip === 'string' ? this.registry.get(idOrClip) : idOrClip
    if (!clip || clip.duration <= 0) return false

    const priority = options?.priority ?? MOTION_PRIORITY.NORMAL
    const layer = Math.max(0, Math.floor(options?.layer ?? 0))
    const blendMode: MotionBlendMode = options?.blendMode ?? 'override'
    const layerPriority = this.getCurrentPriority(layer)
    if (priority !== MOTION_PRIORITY.FORCE && !this.isFinished(layer) && priority < layerPriority) {
      return false
    }

    const fadeIn = Math.max(0, options?.fadeIn ?? clip.fadeIn)
    const fadeOut = Math.max(0, options?.fadeOut ?? clip.fadeOut)
    const speed = clamp(options?.speed ?? 1, 0.1, 4)
    const loop = options?.loop ?? clip.loop
    const weight = clamp(options?.weight ?? 1, 0, 1)

    let maxTrackFadeIn = fadeIn
    for (let i = 0; i < clip.tracks.length; i++) {
      const fi = clip.tracks[i]!.fadeIn
      if (fi !== undefined && fi > maxTrackFadeIn) maxTrackFadeIn = fi
    }
    const retireAt = this.userTime + maxTrackFadeIn
    for (const existing of this.entries) {
      if (existing.layer !== layer) continue
      existing.interrupted = true
      if (existing.endTime < 0 || retireAt < existing.endTime) {
        existing.endTime = retireAt
      }
    }

    const scaledDur = clip.duration / speed
    let mirror = false
    if (clip.mirrorable !== false) {
      if (options?.mirror !== undefined) {
        mirror = options.mirror
        if (clip.defaultSide) {
          const played: MotionSide = mirror
            ? clip.defaultSide === 'left'
              ? 'right'
              : 'left'
            : clip.defaultSide
          this.lastClipSide.set(clip.id, played)
          this.lastPlayedSide = played
        }
      } else if (options?.side && clip.defaultSide) {
        let targetSide: MotionSide
        if (options.side === 'left' || options.side === 'right') {
          targetSide = options.side
        } else {
          const prev = this.lastClipSide.get(clip.id) ?? this.lastPlayedSide
          targetSide = prev ? (prev === 'left' ? 'right' : 'left') : clip.defaultSide
        }
        mirror = clip.defaultSide !== targetSide
        this.lastClipSide.set(clip.id, targetSide)
        this.lastPlayedSide = targetSide
      }
    }

    const entry: QueueEntry = {
      clip,
      priority,
      layer,
      blendMode,
      loop,
      speed,
      weight,
      fadeIn,
      fadeOut,
      mirror,
      onFinish: options?.onFinish,
      onEvent: options?.onEvent,
      startTime: this.userTime,
      endTime: loop ? -1 : this.userTime + scaledDur,
      fadeInStartTime: this.userTime,
      lastEventTime: 0,
      eventsInitialized: false,
      finished: false,
      started: false,
      interrupted: false,
      currentWeight: 0,
      baseSnapshot: null,
    }

    let insertAt = this.entries.length
    while (insertAt > 0 && this.entries[insertAt - 1]!.layer > layer) {
      insertAt--
    }
    this.entries.splice(insertAt, 0, entry)

    this.recomputePriority()
    return true
  }

  startGroup(group: string, options?: PlayMotionOptions): boolean {
    const list = this.groups.get(group)
    if (!list || list.length === 0) return false
    const cursor = this.groupCursor.get(group) ?? 0
    const clip = list[cursor % list.length]!
    this.groupCursor.set(group, (cursor + 1) % list.length)
    return this.start(clip, options)
  }

  update(model: Live2DModel, dtRaw: number, onBaseApplied?: () => void): MotionUpdateResult {
    const dt = clamp(dtRaw, 0, 0.1)
    this.userTime += dt
    this.partTriggers.clear()
    this.frameDrivenParams.clear()

    if (this.entries.length === 0) {
      let restored = false
      for (const pIdx of this.drivenParams) {
        const def = model.params.defaults[pIdx] ?? 0
        const cur = model.params.get(pIdx)
        const next = expDecay(cur, def, 9, dt)
        if (Math.abs(next - def) < 1e-4) {
          model.params.set(pIdx, def, 1)
          this.drivenParams.delete(pIdx)
        } else {
          model.params.set(pIdx, next, 1)
        }
        restored = true
      }
      onBaseApplied?.()
      return {
        updated: restored,
        updatedEyeBlink: false,
        updatedLipSync: false,
        partOpacityTriggers: this.partTriggers,
      }
    }

    const eyeBlinkGroup = model.getGroupParams('EyeBlink')
    const lipSyncGroup = model.getGroupParams('LipSync')
    let updated = false
    let updatedEyeBlink = false
    let updatedLipSync = false
    const remaining: QueueEntry[] = []
    let baseSaved = false

    const finishBasePhase = (): void => {
      if (baseSaved) return
      baseSaved = true
      for (const pIdx of this.drivenParams) {
        if (this.frameDrivenParams.has(pIdx)) continue
        const def = model.params.defaults[pIdx] ?? 0
        const cur = model.params.get(pIdx)
        const next = expDecay(cur, def, 9, dt)
        if (Math.abs(next - def) < 1e-4) {
          model.params.set(pIdx, def, 1)
          this.drivenParams.delete(pIdx)
        } else {
          model.params.set(pIdx, next, 1)
        }
        updated = true
      }
      for (const pIdx of this.frameDrivenParams) {
        this.drivenParams.add(pIdx)
      }
      onBaseApplied?.()
    }

    for (let eIdx = 0; eIdx < this.entries.length; eIdx++) {
      const entry = this.entries[eIdx]!
      const isOverlay = entry.layer > 0 || entry.blendMode === 'additive'
      if (isOverlay && !baseSaved) {
        finishBasePhase()
      }
      const isBaseFirst = eIdx === 0 && !isOverlay
      if (!entry.started) {
        entry.started = true
        if (isBaseFirst) {
          entry.baseSnapshot = new Float32Array(model.params.values)
        }
      }
      const elapsed = Math.max(0, (this.userTime - entry.startTime) * entry.speed)
      const clip = entry.clip

      let localTime = elapsed
      if (entry.loop) {
        localTime = elapsed % clip.duration
      } else if (localTime > clip.duration) {
        localTime = clip.duration
      }

      const fadeInW = evalFadeIn(this.userTime, entry.fadeInStartTime, entry.fadeIn)
      const fadeOutW = entry.interrupted
        ? 1
        : evalFadeOut(this.userTime, entry.endTime, entry.fadeOut)
      const baseWeight = (isOverlay ? fadeInW * fadeOutW : fadeInW) * entry.weight
      entry.currentWeight = fadeInW * fadeOutW * entry.weight

      if (baseWeight > 1e-5) {
        updated = true
        const evalRes = this.applyClip(
          model,
          entry,
          isBaseFirst ? entry.baseSnapshot : null,
          localTime,
          baseWeight,
          eyeBlinkGroup,
          lipSyncGroup,
        )
        if (evalRes.eyeBlink) updatedEyeBlink = true
        if (evalRes.lipSync) updatedLipSync = true
      }

      if (clip.events.length > 0 && entry.onEvent) {
        const prevT = entry.lastEventTime
        const isFirst = !entry.eventsInitialized
        entry.eventsInitialized = true
        if (!isFirst && localTime < prevT) {
          for (const ev of clip.events) {
            if (ev.time > prevT || ev.time <= localTime) entry.onEvent(ev.value)
          }
        } else {
          for (const ev of clip.events) {
            if (
              isFirst
                ? ev.time >= 0 && ev.time <= localTime
                : ev.time > prevT && ev.time <= localTime
            ) {
              entry.onEvent(ev.value)
            }
          }
        }
        entry.lastEventTime = localTime
      }

      const isDone = entry.endTime >= 0 && this.userTime >= entry.endTime
      if (isDone) {
        entry.finished = true
        entry.onFinish?.()
      } else {
        remaining.push(entry)
      }
    }

    if (!baseSaved) {
      finishBasePhase()
    }

    this.entries = remaining
    this.recomputePriority()

    return {
      updated,
      updatedEyeBlink,
      updatedLipSync,
      partOpacityTriggers: this.partTriggers,
    }
  }

  private applyClip(
    model: Live2DModel,
    entry: QueueEntry,
    baseSnapshot: Float32Array | null,
    localTime: number,
    baseWeight: number,
    eyeBlinkGroup: Int32Array,
    lipSyncGroup: Int32Array,
  ): { eyeBlink: boolean; lipSync: boolean } {
    const clip = entry.clip
    let eyeBlinkVal = Number.NaN
    let lipSyncVal = Number.NaN
    let eyeBlinkTouched = false
    let lipSyncTouched = false
    const eyeParamsWritten = this.eyeParamsWritten
    const lipParamsWritten = this.lipParamsWritten
    eyeParamsWritten.clear()
    lipParamsWritten.clear()

    for (let i = 0; i < clip.tracks.length; i++) {
      const track = clip.tracks[i]!
      if (track.target !== 'Model') continue
      if (track.id === 'EyeBlink') {
        eyeBlinkVal = sampleSegments(track.segments, localTime)
        eyeBlinkTouched = true
      } else if (track.id === 'LipSync') {
        lipSyncVal = sampleSegments(track.segments, localTime)
        lipSyncTouched = true
      }
    }

    const mirrored = entry.mirror
    for (let i = 0; i < clip.tracks.length; i++) {
      const track = clip.tracks[i]!
      if (track.target !== 'Parameter') continue
      const targetId = mirrored ? (this.swapParams.get(track.id) ?? track.id) : track.id
      const pIdx = model.params.indexOf(targetId)
      if (pIdx < 0) continue

      const w = this.trackWeight(entry, track, baseWeight)
      if (w <= 1e-5) continue

      let val = sampleSegments(track.segments, localTime)
      if (mirrored && (this.negateParams.has(targetId) || this.negateParams.has(track.id))) {
        val = -val
      }
      if (!Number.isNaN(eyeBlinkVal) && eyeBlinkGroup.includes(pIdx)) {
        val *= eyeBlinkVal
        eyeParamsWritten.add(pIdx)
        eyeBlinkTouched = true
      } else if (eyeBlinkGroup.includes(pIdx)) {
        eyeParamsWritten.add(pIdx)
        eyeBlinkTouched = true
      }

      if (!Number.isNaN(lipSyncVal) && lipSyncGroup.includes(pIdx)) {
        val += lipSyncVal
        lipParamsWritten.add(pIdx)
        lipSyncTouched = true
      } else if (lipSyncGroup.includes(pIdx)) {
        lipParamsWritten.add(pIdx)
        lipSyncTouched = true
      }

      if (entry.blendMode === 'additive') {
        const def = model.params.defaults[pIdx] ?? 0
        model.params.add(pIdx, val - def, w)
      } else if (baseSnapshot && w < 1) {
        const src = baseSnapshot[pIdx] ?? model.params.get(pIdx)
        model.params.set(pIdx, src + (val - src) * w, 1)
      } else {
        model.params.set(pIdx, val, w)
      }
      if (entry.layer === 0 && entry.blendMode === 'override') {
        this.frameDrivenParams.add(pIdx)
      }
    }

    if (!Number.isNaN(eyeBlinkVal)) {
      for (let i = 0; i < eyeBlinkGroup.length; i++) {
        const pIdx = eyeBlinkGroup[i]!
        if (!eyeParamsWritten.has(pIdx)) {
          if (baseSnapshot && baseWeight < 1) {
            const src = baseSnapshot[pIdx] ?? model.params.get(pIdx)
            model.params.set(pIdx, src + (eyeBlinkVal - src) * baseWeight, 1)
          } else {
            model.params.set(pIdx, eyeBlinkVal, baseWeight)
          }
          this.frameDrivenParams.add(pIdx)
        }
      }
    }

    if (!Number.isNaN(lipSyncVal)) {
      for (let i = 0; i < lipSyncGroup.length; i++) {
        const pIdx = lipSyncGroup[i]!
        if (!lipParamsWritten.has(pIdx)) {
          model.params.add(pIdx, lipSyncVal, baseWeight)
        }
      }
    }

    if (!entry.interrupted) {
      for (let i = 0; i < clip.tracks.length; i++) {
        const track = clip.tracks[i]!
        if (track.target !== 'PartOpacity') continue
        const w = this.trackWeight(entry, track, baseWeight)
        if (w <= 1e-5) continue
        const val = clamp(sampleSegments(track.segments, localTime), 0, 1)
        const partId = mirrored ? (this.swapParts.get(track.id) ?? track.id) : track.id
        this.partTriggers.set(partId, val)
        const partIdx = model.parts.indexOf(partId)
        if (partIdx >= 0) {
          model.parts.set(partIdx, val, w)
        }
      }
    }

    return { eyeBlink: eyeBlinkTouched, lipSync: lipSyncTouched }
  }

  private trackWeight(entry: QueueEntry, track: MotionTrack, fallback: number): number {
    if (track.fadeIn === undefined) return fallback
    return evalFadeIn(this.userTime, entry.fadeInStartTime, track.fadeIn) * entry.weight
  }
}
