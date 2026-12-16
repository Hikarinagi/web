import { clamp } from '../math/filters.js'
import type { Live2DModel } from '../model/live2dModel.js'
import { DEFAULT_BREATH_CHANNELS } from '../schema/defaults.js'
import type { BreathChannelSpec } from '../schema/types.js'

const TWO_PI = Math.PI * 2

export class BreathEffect {
  private channels: readonly BreathChannelSpec[] = DEFAULT_BREATH_CHANNELS
  private currentTime = 0
  private reducedMotion = false

  setChannels(channels: readonly BreathChannelSpec[] | undefined): void {
    this.channels = channels && channels.length > 0 ? channels : DEFAULT_BREATH_CHANNELS
  }

  setReducedMotion(enabled: boolean): void {
    this.reducedMotion = enabled
  }

  reset(): void {
    this.currentTime = 0
  }

  update(model: Live2DModel, dtRaw: number): void {
    const dt = clamp(dtRaw, 0, 0.1)
    this.currentTime += dt
    const t = this.currentTime * TWO_PI
    const ampScale = this.reducedMotion ? 0.2 : 1.0

    for (let i = 0; i < this.channels.length; i++) {
      const ch = this.channels[i]!
      if (ch.cycle <= 0) continue
      const pIdx = model.params.indexOf(ch.paramId)
      if (pIdx < 0) continue
      const val = ch.offset + ch.peak * Math.sin(t / ch.cycle)
      model.params.add(pIdx, val * ampScale, ch.weight)
    }
  }
}
