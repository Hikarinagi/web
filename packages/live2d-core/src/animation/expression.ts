import { clamp } from '../math/filters.js'
import type { Live2DModel } from '../model/live2dModel.js'
import type { ExpressionSpec } from '../schema/types.js'

interface ActiveExpressionEntry {
  readonly spec: ExpressionSpec
  readonly startTime: number
  readonly fadeIn: number
  fadeOut: number
  endTime: number
}

interface BlendedParamState {
  add: number
  mult: number
  overwrite: number
}

function easeSine(t: number): number {
  const c = clamp(t, 0, 1)
  return 0.5 - 0.5 * Math.cos(c * Math.PI)
}

export class ExpressionManager {
  private readonly registry = new Map<string, ExpressionSpec>()
  private entries: ActiveExpressionEntry[] = []
  private currentId: string | null = null
  private userTime = 0

  private readonly paramScratch = new Map<number, BlendedParamState>()
  private readonly referencedParams = new Set<number>()
  private readonly entryParamOps = new Map<
    number,
    { value: number; blend: 'Add' | 'Multiply' | 'Overwrite' }
  >()
  private readonly referencedParts = new Set<number>()
  private readonly partScratch = new Map<number, number>()
  private readonly entryPartOps = new Map<number, number>()

  register(spec: ExpressionSpec): void {
    this.registry.set(spec.id, spec)
  }

  get(id: string): ExpressionSpec | undefined {
    return this.registry.get(id)
  }

  getCurrentId(): string | null {
    return this.currentId
  }

  getIds(): string[] {
    return Array.from(this.registry.keys())
  }

  clear(): void {
    this.registry.clear()
    this.entries = []
    this.currentId = null
  }

  reset(): void {
    this.entries = []
    this.currentId = null
    this.userTime = 0
  }

  isTransitioning(): boolean {
    for (const e of this.entries) {
      if (e.endTime >= 0 && this.userTime < e.endTime) return true
      if (e.fadeIn > 0 && this.userTime - e.startTime < e.fadeIn) return true
    }
    return false
  }

  setExpression(id: string, fadeInOverride?: number): boolean {
    const spec = this.registry.get(id)
    if (!spec) return false

    const fadeIn = Math.max(0, fadeInOverride ?? spec.fadeInTime ?? 0.5)
    const fadeOut = Math.max(0, spec.fadeOutTime ?? 0.5)

    this.entries.push({
      spec,
      startTime: this.userTime,
      fadeIn,
      fadeOut,
      endTime: -1,
    })
    this.currentId = id
    return true
  }

  clearExpression(fadeOutSec?: number): void {
    for (const entry of this.entries) {
      if (entry.endTime < 0) {
        const fo = Math.max(0, fadeOutSec ?? entry.fadeOut)
        entry.fadeOut = fo
        entry.endTime = this.userTime + fo
      }
    }
    this.currentId = null
  }

  update(model: Live2DModel, dtRaw: number): void {
    const dt = clamp(dtRaw, 0, 0.1)
    this.userTime += dt
    if (this.entries.length === 0) return

    this.referencedParams.clear()
    this.referencedParts.clear()
    this.partScratch.clear()
    const kept: ActiveExpressionEntry[] = []

    for (let i = 0; i < this.entries.length; i++) {
      const spec = this.entries[i]!.spec
      for (let j = 0; j < spec.parameters.length; j++) {
        const pIdx = model.params.indexOf(spec.parameters[j]!.id)
        if (pIdx >= 0) this.referencedParams.add(pIdx)
      }
      if (spec.partOpacities) {
        for (const partId in spec.partOpacities) {
          const partIdx = model.parts.indexOf(partId)
          if (partIdx >= 0) this.referencedParts.add(partIdx)
        }
      }
    }

    for (const pIdx of this.referencedParams) {
      let state = this.paramScratch.get(pIdx)
      if (!state) {
        state = { add: 0, mult: 1, overwrite: 0 }
        this.paramScratch.set(pIdx, state)
      }
      state.add = 0
      state.mult = 1
      state.overwrite = model.params.get(pIdx)
    }

    for (const partIdx of this.referencedParts) {
      this.partScratch.set(partIdx, model.parts.get(partIdx))
    }

    let firstValid = true
    for (let i = 0; i < this.entries.length; i++) {
      const entry = this.entries[i]!
      const wIn = entry.fadeIn <= 0 ? 1 : easeSine((this.userTime - entry.startTime) / entry.fadeIn)
      const wOut =
        entry.endTime < 0
          ? 1
          : entry.fadeOut <= 0
            ? 0
            : easeSine((entry.endTime - this.userTime) / Math.max(1e-4, entry.fadeOut))
      const weight = clamp(wIn * wOut, 0, 1)

      this.entryParamOps.clear()
      for (let j = 0; j < entry.spec.parameters.length; j++) {
        const op = entry.spec.parameters[j]!
        const pIdx = model.params.indexOf(op.id)
        if (pIdx >= 0) this.entryParamOps.set(pIdx, op)
      }

      for (const pIdx of this.referencedParams) {
        const acc = this.paramScratch.get(pIdx)!
        const baseVal = model.params.get(pIdx)
        const op = this.entryParamOps.get(pIdx)
        const targetAdd = op?.blend === 'Add' ? op.value : 0
        const targetMult = op?.blend === 'Multiply' ? op.value : 1
        const targetOver = op?.blend === 'Overwrite' ? op.value : baseVal

        if (firstValid) {
          acc.add = targetAdd * weight
          acc.mult = 1 + (targetMult - 1) * weight
          acc.overwrite = baseVal + (targetOver - baseVal) * weight
        } else {
          acc.add = acc.add * (1 - weight) + targetAdd * weight
          acc.mult = acc.mult * (1 - weight) + targetMult * weight
          acc.overwrite = acc.overwrite * (1 - weight) + targetOver * weight
        }
      }

      if (this.referencedParts.size > 0) {
        this.entryPartOps.clear()
        if (entry.spec.partOpacities) {
          for (const partId in entry.spec.partOpacities) {
            const partIdx = model.parts.indexOf(partId)
            const val = entry.spec.partOpacities[partId]
            if (partIdx >= 0 && val !== undefined) {
              this.entryPartOps.set(partIdx, clamp(val, 0, 1))
            }
          }
        }
        for (const partIdx of this.referencedParts) {
          const baseOp = model.parts.get(partIdx)
          const targetOp = this.entryPartOps.get(partIdx) ?? baseOp
          const prevOp = firstValid ? baseOp : (this.partScratch.get(partIdx) ?? baseOp)
          this.partScratch.set(partIdx, prevOp * (1 - weight) + targetOp * weight)
        }
      }

      firstValid = false

      const expired = entry.endTime >= 0 && this.userTime >= entry.endTime
      if (!expired) {
        kept.push(entry)
      }
    }

    for (const pIdx of this.referencedParams) {
      const state = this.paramScratch.get(pIdx)!
      const finalVal = (state.overwrite + state.add) * state.mult
      model.params.set(pIdx, finalVal, 1)
    }

    for (const partIdx of this.referencedParts) {
      model.parts.set(partIdx, this.partScratch.get(partIdx)!, 1)
    }

    if (kept.length > 1) {
      const newest = kept[kept.length - 1]!
      const newestFull =
        newest.endTime < 0 &&
        (newest.fadeIn <= 0 || this.userTime - newest.startTime >= newest.fadeIn)
      if (newestFull) {
        this.entries = [newest]
        return
      }
    }
    this.entries = kept
  }
}
