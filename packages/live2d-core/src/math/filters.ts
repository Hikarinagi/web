export function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge0 === edge1) return x < edge0 ? 0 : 1
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1)
  return t * t * (3 - 2 * t)
}

export function expDecay(current: number, target: number, lambda: number, dt: number): number {
  return target + (current - target) * Math.exp(-lambda * Math.max(0, dt))
}

export class OneEuroFilter {
  private xPrev: number | null = null
  private dxPrev = 0
  private minCutoff: number
  private beta: number
  private dCutoff: number

  constructor(minCutoff = 1.6, beta = 0.06, dCutoff = 1.0) {
    this.minCutoff = minCutoff
    this.beta = beta
    this.dCutoff = dCutoff
  }

  setParams(minCutoff: number, beta: number, dCutoff = this.dCutoff): void {
    this.minCutoff = minCutoff
    this.beta = beta
    this.dCutoff = dCutoff
  }

  reset(): void {
    this.xPrev = null
    this.dxPrev = 0
  }

  filter(x: number, dt: number): number {
    if (this.xPrev === null) {
      this.xPrev = x
      return x
    }
    const safeDt = Math.max(0.001, dt)
    const dx = (x - this.xPrev) / safeDt
    const ad = 1 / (1 + 1 / (2 * Math.PI * this.dCutoff * safeDt))
    const dxHat = ad * dx + (1 - ad) * this.dxPrev
    const cutoff = this.minCutoff + this.beta * Math.abs(dxHat)
    const a = 1 / (1 + 1 / (2 * Math.PI * cutoff * safeDt))
    const xHat = a * x + (1 - a) * this.xPrev
    this.xPrev = xHat
    this.dxPrev = dxHat
    return xHat
  }
}

export class SpringDamper {
  value: number
  velocity = 0
  stiffness: number
  damping: number

  constructor(stiffness = 120, damping = 16, initial = 0) {
    this.stiffness = stiffness
    this.damping = damping
    this.value = initial
  }

  step(dt: number, target: number): number {
    const safeDt = clamp(dt, 0.0005, 0.05)
    const accel = (target - this.value) * this.stiffness
    this.velocity += accel * safeDt
    this.velocity *= Math.exp(-this.damping * safeDt)
    this.value += this.velocity * safeDt
    return this.value
  }

  impulse(deltaVelocity: number): void {
    this.velocity += deltaVelocity
  }

  set(value: number, velocity = 0): void {
    this.value = value
    this.velocity = velocity
  }

  reset(initial = 0): void {
    this.value = initial
    this.velocity = 0
  }

  isSettled(target: number, eps = 1e-3): boolean {
    return Math.abs(this.value - target) < eps && Math.abs(this.velocity) < eps * 2
  }
}

export class SpringDamper2D {
  readonly x: SpringDamper
  readonly y: SpringDamper

  constructor(stiffness = 120, damping = 16, initX = 0, initY = 0) {
    this.x = new SpringDamper(stiffness, damping, initX)
    this.y = new SpringDamper(stiffness, damping, initY)
  }

  step(dt: number, targetX: number, targetY: number): [number, number] {
    return [this.x.step(dt, targetX), this.y.step(dt, targetY)]
  }

  impulse(vx: number, vy: number): void {
    this.x.impulse(vx)
    this.y.impulse(vy)
  }

  reset(initX = 0, initY = 0): void {
    this.x.reset(initX)
    this.y.reset(initY)
  }

  isSettled(targetX: number, targetY: number, eps = 1e-3): boolean {
    return this.x.isSettled(targetX, eps) && this.y.isSettled(targetY, eps)
  }
}
