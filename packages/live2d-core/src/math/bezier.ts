export function bernstein3(t: number): [number, number, number, number] {
  const s = 1 - t
  const s2 = s * s
  const t2 = t * t
  return [s2 * s, 3 * s2 * t, 3 * s * t2, t2 * t]
}

export function evalCubicWarp(
  u: number,
  v: number,
  gridDx: Float32Array | readonly number[],
  gridDy: Float32Array | readonly number[],
): [number, number] {
  const bu = bernstein3(u)
  const bv = bernstein3(v)
  let dx = 0
  let dy = 0
  for (let j = 0; j < 4; j++) {
    const wj = bv[j]!
    const row = j * 4
    for (let i = 0; i < 4; i++) {
      const w = wj * bu[i]!
      dx += w * (gridDx[row + i] ?? 0)
      dy += w * (gridDy[row + i] ?? 0)
    }
  }
  return [dx, dy]
}

export function evalCubicWarpInto(
  u: number,
  v: number,
  gridDx: Float32Array | readonly number[],
  gridDy: Float32Array | readonly number[],
  out: Float32Array,
  offset = 0,
): void {
  const su = 1 - u
  const su2 = su * su
  const u2 = u * u
  const bu0 = su2 * su
  const bu1 = 3 * su2 * u
  const bu2 = 3 * su * u2
  const bu3 = u2 * u

  const sv = 1 - v
  const sv2 = sv * sv
  const v2 = v * v
  const bv0 = sv2 * sv
  const bv1 = 3 * sv2 * v
  const bv2 = 3 * sv * v2
  const bv3 = v2 * v

  out[offset] =
    bv0 * (bu0 * gridDx[0]! + bu1 * gridDx[1]! + bu2 * gridDx[2]! + bu3 * gridDx[3]!) +
    bv1 * (bu0 * gridDx[4]! + bu1 * gridDx[5]! + bu2 * gridDx[6]! + bu3 * gridDx[7]!) +
    bv2 * (bu0 * gridDx[8]! + bu1 * gridDx[9]! + bu2 * gridDx[10]! + bu3 * gridDx[11]!) +
    bv3 * (bu0 * gridDx[12]! + bu1 * gridDx[13]! + bu2 * gridDx[14]! + bu3 * gridDx[15]!)

  out[offset + 1] =
    bv0 * (bu0 * gridDy[0]! + bu1 * gridDy[1]! + bu2 * gridDy[2]! + bu3 * gridDy[3]!) +
    bv1 * (bu0 * gridDy[4]! + bu1 * gridDy[5]! + bu2 * gridDy[6]! + bu3 * gridDy[7]!) +
    bv2 * (bu0 * gridDy[8]! + bu1 * gridDy[9]! + bu2 * gridDy[10]! + bu3 * gridDy[11]!) +
    bv3 * (bu0 * gridDy[12]! + bu1 * gridDy[13]! + bu2 * gridDy[14]! + bu3 * gridDy[15]!)
}

export function evalBezier1D(u: number, p0: number, p1: number, p2: number, p3: number): number {
  const s = 1 - u
  const s2 = s * s
  const u2 = u * u
  return s2 * s * p0 + 3 * s2 * u * p1 + 3 * s * u2 * p2 + u2 * u * p3
}

export function evalCubicEasing(t: number, x1: number, y1: number, x2: number, y2: number): number {
  if (t <= 0) return 0
  if (t >= 1) return 1
  if (x1 === y1 && x2 === y2) return t

  const cx = 3 * x1
  const bx = 3 * (x2 - x1) - cx
  const ax = 1 - cx - bx

  const cy = 3 * y1
  const by = 3 * (y2 - y1) - cy
  const ay = 1 - cy - by

  let u = t
  let lo = 0
  let hi = 1
  for (let i = 0; i < 8; i++) {
    const x = ((ax * u + bx) * u + cx) * u - t
    if (Math.abs(x) < 1e-6) break
    if (x < 0) lo = u
    else hi = u
    const dx = (3 * ax * u + 2 * bx) * u + cx
    if (Math.abs(dx) > 1e-6) {
      const next = u - x / dx
      u = next > lo && next < hi ? next : 0.5 * (lo + hi)
    } else {
      u = 0.5 * (lo + hi)
    }
  }

  return ((ay * u + by) * u + cy) * u
}
