import { clamp } from '../math/filters.js'
import type { Rect2D } from '../schema/types.js'

export function computeLookTarget(
  clientX: number,
  clientY: number,
  rect: Rect2D,
  viewportW?: number,
  viewportH?: number,
): [number, number] {
  const cx = rect.x + rect.w * 0.5
  const cy = rect.y + rect.h * 0.36
  const vw =
    viewportW !== undefined && Number.isFinite(viewportW) && viewportW > 0 ? viewportW : 1280
  const vh =
    viewportH !== undefined && Number.isFinite(viewportH) && viewportH > 0 ? viewportH : 800
  const dx = clientX - cx
  const dy = cy - clientY
  const rxNeg = clamp(cx, 150, 480)
  const rxPos = clamp(vw - cx, 150, 480)
  const ryPos = clamp(cy, 150, 400)
  const ryNeg = clamp(vh - cy, 130, 340)
  const rx = dx >= 0 ? rxPos : rxNeg
  const ry = dy >= 0 ? ryPos : ryNeg
  const nx = Math.tanh((dx / rx) * 1.25)
  const ny = Math.tanh((dy / ry) * 1.25)
  return [nx, ny]
}

export function computeDragDelta(
  startX: number,
  startY: number,
  currentX: number,
  currentY: number,
  scalePx = 48,
  limit = 1.25,
): [number, number] {
  const denom = Math.max(8, scalePx)
  return [
    clamp((currentX - startX) / denom, -limit, limit),
    clamp((currentY - startY) / denom, -limit, limit),
  ]
}

export class HitAreaStreakTracker {
  private readonly windowMs: number
  private lastArea: string | null = null
  private lastTimeMs = 0
  private count = 0

  constructor(windowMs = 4500) {
    this.windowMs = windowMs
  }

  record(area: string, nowMs = Date.now()): number {
    if (this.lastArea === area && nowMs - this.lastTimeMs <= this.windowMs) {
      this.count += 1
    } else {
      this.lastArea = area
      this.count = 1
    }
    this.lastTimeMs = nowMs
    return this.count
  }

  getCount(area: string, nowMs = Date.now()): number {
    if (this.lastArea !== area || nowMs - this.lastTimeMs > this.windowMs) {
      return 0
    }
    return this.count
  }

  reset(): void {
    this.lastArea = null
    this.lastTimeMs = 0
    this.count = 0
  }
}
