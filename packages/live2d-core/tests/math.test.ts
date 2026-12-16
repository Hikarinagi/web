import { describe, expect, it } from 'vitest'
import {
  bernstein3,
  createMat2D,
  evalBezier1D,
  evalCubicEasing,
  evalCubicWarp,
  evalCubicWarpInto,
  fbm1D,
  fromTransform2D,
  invertMat2D,
  multiplyMat2D,
  OneEuroFilter,
  SpringDamper,
  SpringDamper2D,
  transformPoint,
} from '../src/math/index.js'

describe('Math Primitives', () => {
  it('satisfies Bernstein cubic partition of unity', () => {
    for (const t of [0, 0.15, 0.37, 0.5, 0.82, 1]) {
      const b = bernstein3(t)
      expect(b[0] + b[1] + b[2] + b[3]).toBeCloseTo(1, 6)
    }
  })

  it('evaluates 4x4 Cubic Bezier warp identically between alloc and zero-GC variants', () => {
    const gridDx = new Float32Array(16)
    const gridDy = new Float32Array(16)
    for (let i = 0; i < 16; i++) {
      gridDx[i] = (i % 4) * 3 - 4.5
      gridDy[i] = Math.floor(i / 4) * 2 - 3
    }

    const out = new Float32Array(4)
    for (const u of [0, 0.25, 0.6, 1]) {
      for (const v of [0, 0.4, 0.85, 1]) {
        const [dx, dy] = evalCubicWarp(u, v, gridDx, gridDy)
        evalCubicWarpInto(u, v, gridDx, gridDy, out, 2)
        expect(out[2]).toBeCloseTo(dx, 5)
        expect(out[3]).toBeCloseTo(dy, 5)
      }
    }

    expect(evalCubicWarp(0, 0, gridDx, gridDy)).toEqual([gridDx[0], gridDy[0]])
    expect(evalCubicWarp(1, 1, gridDx, gridDy)).toEqual([gridDx[15], gridDy[15]])
  })

  it('evaluates 1D Bezier path and cubic easing accurately', () => {
    expect(evalBezier1D(0, 2, 10, -4, 8)).toBeCloseTo(2, 6)
    expect(evalBezier1D(1, 2, 10, -4, 8)).toBeCloseTo(8, 6)
    expect(evalBezier1D(0.5, 0, 10, 10, 0)).toBeCloseTo(7.5, 6)

    expect(evalCubicEasing(0, 0.22, 1, 0.36, 1)).toBe(0)
    expect(evalCubicEasing(1, 0.22, 1, 0.36, 1)).toBe(1)
    expect(evalCubicEasing(0.5, 0.5, 0.5, 0.5, 0.5)).toBeCloseTo(0.5, 5)

    expect(evalCubicEasing(0.3, 0.22, 1, 0.36, 1)).toBeGreaterThan(0.5)
  })

  it('filters high-frequency jitter with OneEuroFilter while tracking large steps', () => {
    const filter = new OneEuroFilter(1.2, 0.08, 1.0)
    filter.filter(0, 1 / 60)
    let maxJitter = 0
    for (let i = 0; i < 40; i++) {
      const noisy = (i % 2 === 0 ? 1 : -1) * 0.05
      const out = filter.filter(noisy, 1 / 60)
      maxJitter = Math.max(maxJitter, Math.abs(out))
    }
    expect(maxJitter).toBeLessThan(0.025)

    let stepped = 0
    for (let i = 0; i < 25; i++) {
      stepped = filter.filter(1.0, 1 / 60)
    }
    expect(stepped).toBeGreaterThan(0.92)
  })

  it('converges SpringDamper and SpringDamper2D smoothly to targets', () => {
    const s = new SpringDamper(140, 18, 0)
    for (let i = 0; i < 120; i++) {
      s.step(1 / 60, 1.0)
    }
    expect(s.value).toBeCloseTo(1.0, 2)
    expect(s.isSettled(1.0, 0.01)).toBe(true)

    const s2 = new SpringDamper2D(120, 16)
    s2.impulse(12, -8)
    const [x1, y1] = s2.step(1 / 60, 0, 0)
    expect(x1).toBeGreaterThan(0)
    expect(y1).toBeLessThan(0)
  })

  it('inverts and composes 2D affine matrices cleanly', () => {
    const m = createMat2D()
    fromTransform2D(m, 25, -14, Math.PI / 6, 1.2, 0.9, 100, 200)
    const inv = createMat2D()
    expect(invertMat2D(inv, m)).toBe(true)

    const id = createMat2D()
    multiplyMat2D(id, inv, m)
    const pt = new Float32Array(2)
    transformPoint(id, 42, -73, pt)
    expect(pt[0]).toBeCloseTo(42, 4)
    expect(pt[1]).toBeCloseTo(-73, 4)

    for (let i = 0; i < 50; i++) {
      const n = fbm1D(i * 0.13, 2.5)
      expect(Math.abs(n)).toBeLessThanOrEqual(1.01)
    }
  })
})
