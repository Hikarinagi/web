import { clamp } from '../math/filters.js'
import type { Live2DModel } from '../model/live2dModel.js'

export interface EyeBlinkOptions {
  readonly intervalSec?: number
  readonly doubleBlinkChance?: number
  readonly closeSec?: number
  readonly holdSec?: number
  readonly openSec?: number
  readonly rng?: () => number
}

export class EyeBlinkEffect {
  private readonly intervalSec: number
  private readonly doubleBlinkChance: number
  private readonly closeSec: number
  private readonly holdSec: number
  private readonly openSec: number
  private readonly rng: () => number

  private timer: number
  private elapsed = -1
  private pendingDouble = false

  constructor(options?: EyeBlinkOptions) {
    this.intervalSec = options?.intervalSec ?? 3.6
    this.doubleBlinkChance = options?.doubleBlinkChance ?? 0.16
    this.closeSec = options?.closeSec ?? 0.055
    this.holdSec = options?.holdSec ?? 0.02
    this.openSec = options?.openSec ?? 0.1
    this.rng = options?.rng ?? Math.random
    this.timer = Math.max(1.0, this.intervalSec * 0.7)
  }

  trigger(): void {
    if (this.elapsed < 0) {
      this.elapsed = 0
    }
  }

  reset(): void {
    this.elapsed = -1
    this.pendingDouble = false
    this.timer = Math.max(1.0, this.intervalSec * 0.7)
  }

  isBlinking(): boolean {
    return this.elapsed >= 0
  }

  update(model: Live2DModel, dtRaw: number, motionUpdatedEyeBlink: boolean): void {
    const dt = clamp(dtRaw, 0, 0.1)
    if (motionUpdatedEyeBlink) {
      this.elapsed = -1
      return
    }

    const group = model.getGroupParams('EyeBlink')
    if (group.length === 0) return

    const total = this.closeSec + this.holdSec + this.openSec
    if (this.elapsed < 0) {
      this.timer -= dt
      if (this.timer <= 0) {
        this.elapsed = 0
        if (this.pendingDouble) {
          this.pendingDouble = false
          this.timer = Math.max(1.2, this.intervalSec * (0.7 + this.rng() * 0.65))
        } else if (this.rng() < this.doubleBlinkChance) {
          this.pendingDouble = true
          this.timer = 0.22
        } else {
          this.timer = Math.max(1.2, this.intervalSec * (0.65 + this.rng() * 0.75))
        }
      }
      return
    }

    this.elapsed += dt
    if (this.elapsed >= total) {
      this.elapsed = -1
      return
    }

    let closed: number
    if (this.elapsed < this.closeSec) {
      closed = Math.sin((this.elapsed / Math.max(1e-4, this.closeSec)) * (Math.PI * 0.5))
    } else if (this.elapsed < this.closeSec + this.holdSec) {
      closed = 1
    } else {
      const openT = (this.elapsed - this.closeSec - this.holdSec) / Math.max(1e-4, this.openSec)
      closed = Math.cos(openT * (Math.PI * 0.5))
    }

    const mult = clamp(1 - closed, 0, 1)
    for (let i = 0; i < group.length; i++) {
      model.params.multiply(group[i]!, mult, 1)
    }
  }
}
