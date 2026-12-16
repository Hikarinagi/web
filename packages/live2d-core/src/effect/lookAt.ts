import { clamp, expDecay, OneEuroFilter, SpringDamper2D } from '../math/filters.js'
import type { Live2DModel } from '../model/live2dModel.js'
import { DEFAULT_LOOK_AT_BINDING } from '../schema/defaults.js'
import type { LookAtBindingSpec } from '../schema/types.js'

export interface LookAtOptions {
  readonly fatigueDelay?: number
  readonly fatigueDecay?: number
}

export class LookAtEffect {
  private enabled = true
  private hasTarget = false
  private rawX = 0
  private rawY = 0
  private idleSinceMove = 0
  private attention = 0
  private gain = 1
  private binding: LookAtBindingSpec = DEFAULT_LOOK_AT_BINDING

  private readonly fatigueDelay: number
  private readonly fatigueDecay: number
  private readonly filterX = new OneEuroFilter(2.4, 0.08, 1.2)
  private readonly filterY = new OneEuroFilter(2.4, 0.08, 1.2)
  private readonly eyeSpring = new SpringDamper2D(140, 18.5)
  private readonly headSpring = new SpringDamper2D(82, 14)
  private readonly bodySpring = new SpringDamper2D(32, 9)

  constructor(options?: LookAtOptions) {
    this.fatigueDelay = options?.fatigueDelay ?? 30
    this.fatigueDecay = options?.fatigueDecay ?? 4.0
  }

  setBinding(spec: LookAtBindingSpec | undefined): void {
    this.binding = spec ?? DEFAULT_LOOK_AT_BINDING
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled
    if (!enabled) this.hasTarget = false
  }

  setTarget(x: number, y: number): void {
    if (!this.enabled) return
    const nx = Number.isFinite(x) ? clamp(x, -1, 1) : 0
    const ny = Number.isFinite(y) ? clamp(y, -1, 1) : 0
    if (Math.hypot(nx - this.rawX, ny - this.rawY) > 0.015) {
      this.idleSinceMove = 0
    }
    this.rawX = nx
    this.rawY = ny
    this.hasTarget = true
  }

  clearTarget(): void {
    this.hasTarget = false
  }

  isActive(): boolean {
    if (this.hasTarget && this.idleSinceMove < this.fatigueDelay + this.fatigueDecay) {
      return !this.headSpring.isSettled(
        this.rawX * this.attention,
        this.rawY * this.attention,
        0.008,
      )
    }
    return !this.headSpring.isSettled(0, 0, 0.008) || !this.eyeSpring.isSettled(0, 0, 0.008)
  }

  reset(): void {
    this.hasTarget = false
    this.rawX = 0
    this.rawY = 0
    this.idleSinceMove = 0
    this.attention = 0
    this.gain = 1
    this.filterX.reset()
    this.filterY.reset()
    this.eyeSpring.reset()
    this.headSpring.reset()
    this.bodySpring.reset()
  }

  update(model: Live2DModel, dtRaw: number, weight = 1): void {
    const dt = clamp(dtRaw, 0.001, 0.05)

    let targetAttention = 0
    if (this.enabled && this.hasTarget) {
      this.idleSinceMove += dt
      if (this.idleSinceMove <= this.fatigueDelay) {
        targetAttention = 1
      } else {
        targetAttention = Math.max(
          0,
          1 - (this.idleSinceMove - this.fatigueDelay) / Math.max(0.1, this.fatigueDecay),
        )
      }
    }
    const attRate = targetAttention > this.attention ? 6.5 : 3.2
    this.attention = expDecay(this.attention, targetAttention, attRate, dt)

    const targetGain = clamp(weight, 0, 1)
    const gainRate = targetGain < this.gain ? 5.2 : 3.2
    this.gain = expDecay(this.gain, targetGain, gainRate, dt)

    const scale = this.attention * this.gain
    const fx = this.filterX.filter(this.rawX, dt) * scale
    const fy = this.filterY.filter(this.rawY, dt) * scale

    const [ex, ey] = this.eyeSpring.step(dt, fx, fy)
    const [hx, hy] = this.headSpring.step(dt, fx, fy)
    const [bx, by] = this.bodySpring.step(dt, fx, fy)

    for (let i = 0; i < this.binding.bindings.length; i++) {
      const b = this.binding.bindings[i]!
      const pIdx = model.params.indexOf(b.paramId)
      if (pIdx < 0) continue

      const cx = b.channel === 'eye' ? ex : b.channel === 'body' ? bx : hx
      const cy = b.channel === 'eye' ? ey : b.channel === 'body' ? by : hy

      let delta = 0
      if (b.scaleX) delta += cx * b.scaleX
      if (b.scaleY) delta += cy * b.scaleY
      if (b.scaleYPos !== undefined || b.scaleYNeg !== undefined) {
        delta += cy >= 0 ? cy * (b.scaleYPos ?? 0) : cy * (b.scaleYNeg ?? 0)
      }
      if (b.scaleXY) delta += cx * cy * b.scaleXY

      if (Math.abs(delta) > 1e-6) {
        model.params.add(pIdx, delta, 1)
      }
    }
  }
}
