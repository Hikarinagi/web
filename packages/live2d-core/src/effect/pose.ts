import { clamp } from '../math/filters.js'
import type { Live2DModel } from '../model/live2dModel.js'
import type { PoseSpec } from '../schema/types.js'

const EPSILON = 0.001
const DEFAULT_FADE_IN_SEC = 0.5
const PHI = 0.5
const BACK_OPACITY_THRESHOLD = 0.15

interface PoseEntryRuntime {
  readonly id: string
  partIndex: number
  paramIndex: number
  readonly linkIds: readonly string[]
  linkPartIndices: Int32Array
  opacity: number
}

interface PoseGroupRuntime {
  readonly entries: readonly PoseEntryRuntime[]
  activeIndex: number
}

export class PoseController {
  private fadeTimeSec = DEFAULT_FADE_IN_SEC
  private groups: PoseGroupRuntime[] = []
  private readonly lookup = new Map<string, { groupIndex: number; entryIndex: number }>()
  private boundModel: Live2DModel | null = null

  configure(spec: PoseSpec | undefined, model: Live2DModel): void {
    this.groups = []
    this.lookup.clear()
    this.boundModel = model
    this.fadeTimeSec =
      spec?.fadeInTime !== undefined && spec.fadeInTime >= 0 ? spec.fadeInTime : DEFAULT_FADE_IN_SEC

    if (!spec) return

    for (let gIdx = 0; gIdx < spec.groups.length; gIdx++) {
      const rawGroup = spec.groups[gIdx]!
      const entries: PoseEntryRuntime[] = []
      for (let eIdx = 0; eIdx < rawGroup.length; eIdx++) {
        const item = rawGroup[eIdx]!
        const partIndex = model.parts.indexOf(item.id)
        const paramIndex = model.params.indexOf(item.id)
        const linkIds = item.link ?? []
        const linkPartIndices = new Int32Array(linkIds.length)
        for (let k = 0; k < linkIds.length; k++) {
          linkPartIndices[k] = model.parts.indexOf(linkIds[k]!)
        }
        entries.push({
          id: item.id,
          partIndex,
          paramIndex,
          linkIds,
          linkPartIndices,
          opacity: eIdx === 0 ? 1 : 0,
        })
        this.lookup.set(item.id, { groupIndex: gIdx, entryIndex: eIdx })
      }
      if (entries.length > 0) {
        this.groups.push({ entries, activeIndex: 0 })
      }
    }

    this.reset(model)
  }

  reset(model: Live2DModel): void {
    this.boundModel = model
    for (const group of this.groups) {
      group.activeIndex = 0
      for (let i = 0; i < group.entries.length; i++) {
        const entry = group.entries[i]!
        const op = i === 0 ? 1 : 0
        entry.opacity = op
        if (entry.partIndex >= 0) model.parts.set(entry.partIndex, op, 1)
        if (entry.paramIndex >= 0) model.params.set(entry.paramIndex, op, 1)
        for (let k = 0; k < entry.linkPartIndices.length; k++) {
          const li = entry.linkPartIndices[k]!
          if (li >= 0) model.parts.set(li, op, 1)
        }
      }
    }
  }

  setPose(partId: string): boolean {
    const ref = this.lookup.get(partId)
    if (!ref) return false
    const group = this.groups[ref.groupIndex]
    if (!group) return false
    group.activeIndex = ref.entryIndex
    if (this.boundModel) {
      for (let i = 0; i < group.entries.length; i++) {
        const e = group.entries[i]!
        if (e.paramIndex >= 0) {
          this.boundModel.params.set(e.paramIndex, i === ref.entryIndex ? 1 : 0, 1)
        }
      }
    }
    return true
  }

  isTransitioning(): boolean {
    for (const group of this.groups) {
      for (let i = 0; i < group.entries.length; i++) {
        const e = group.entries[i]!
        const target = i === group.activeIndex ? 1 : 0
        if (Math.abs(e.opacity - target) > 1e-3) return true
      }
    }
    return false
  }

  update(
    model: Live2DModel,
    dtRaw: number,
    motionPartTriggers?: ReadonlyMap<string, number>,
  ): void {
    if (this.groups.length === 0) return
    const dt = Math.max(0, dtRaw)

    for (let gIdx = 0; gIdx < this.groups.length; gIdx++) {
      const group = this.groups[gIdx]!

      let visibleIndex = -1
      if (motionPartTriggers && motionPartTriggers.size > 0) {
        let bestTrig = EPSILON
        for (let i = 0; i < group.entries.length; i++) {
          const trig = motionPartTriggers.get(group.entries[i]!.id)
          if (trig !== undefined && trig > bestTrig) {
            bestTrig = trig
            visibleIndex = i
          }
        }
      }
      if (visibleIndex < 0) {
        let bestVal = EPSILON
        for (let i = 0; i < group.entries.length; i++) {
          const pIdx = group.entries[i]!.paramIndex
          if (pIdx >= 0) {
            const v = model.params.get(pIdx)
            if (v > bestVal) {
              bestVal = v
              visibleIndex = i
            }
          }
        }
      }
      if (visibleIndex < 0) {
        visibleIndex = group.activeIndex
      } else {
        group.activeIndex = visibleIndex
      }

      const activeEntry = group.entries[visibleIndex]!
      let newOpacity =
        this.fadeTimeSec <= 0 ? 1 : Math.min(1, activeEntry.opacity + dt / this.fadeTimeSec)
      activeEntry.opacity = newOpacity

      for (let i = 0; i < group.entries.length; i++) {
        const entry = group.entries[i]!
        if (i === visibleIndex) {
          if (entry.partIndex >= 0) model.parts.set(entry.partIndex, newOpacity, 1)
          if (entry.paramIndex >= 0) model.params.set(entry.paramIndex, newOpacity, 1)
          continue
        }

        let a1: number
        if (newOpacity < PHI) {
          a1 = (newOpacity * (PHI - 1)) / PHI + 1
        } else {
          a1 = ((1 - newOpacity) * PHI) / (1 - PHI)
        }

        const backOpacity = (1 - a1) * (1 - newOpacity)
        if (backOpacity > BACK_OPACITY_THRESHOLD && newOpacity < 1) {
          a1 = 1 - BACK_OPACITY_THRESHOLD / (1 - newOpacity)
        }

        const nextOp = clamp(Math.min(entry.opacity, a1), 0, 1)
        entry.opacity = nextOp
        if (entry.partIndex >= 0) model.parts.set(entry.partIndex, nextOp, 1)
        if (entry.paramIndex >= 0) model.params.set(entry.paramIndex, nextOp, 1)
      }

      for (const entry of group.entries) {
        const op = entry.opacity
        for (let k = 0; k < entry.linkPartIndices.length; k++) {
          const li = entry.linkPartIndices[k]!
          if (li >= 0) model.parts.set(li, op, 1)
        }
      }
    }
  }
}
