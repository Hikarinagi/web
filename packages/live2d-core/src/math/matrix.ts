export type Mat2D = Float32Array

export function createMat2D(): Mat2D {
  const m = new Float32Array(6)
  m[0] = 1
  m[3] = 1
  return m
}

export function identityMat2D(out: Mat2D): Mat2D {
  out[0] = 1
  out[1] = 0
  out[2] = 0
  out[3] = 1
  out[4] = 0
  out[5] = 0
  return out
}

export function multiplyMat2D(out: Mat2D, a: Mat2D, b: Mat2D): Mat2D {
  const a0 = a[0]!
  const a1 = a[1]!
  const a2 = a[2]!
  const a3 = a[3]!
  const a4 = a[4]!
  const a5 = a[5]!
  const b0 = b[0]!
  const b1 = b[1]!
  const b2 = b[2]!
  const b3 = b[3]!
  const b4 = b[4]!
  const b5 = b[5]!

  out[0] = a0 * b0 + a2 * b1
  out[1] = a1 * b0 + a3 * b1
  out[2] = a0 * b2 + a2 * b3
  out[3] = a1 * b2 + a3 * b3
  out[4] = a0 * b4 + a2 * b5 + a4
  out[5] = a1 * b4 + a3 * b5 + a5
  return out
}

export function fromTransform2D(
  out: Mat2D,
  tx: number,
  ty: number,
  rotRad: number,
  sx = 1,
  sy = 1,
  pivotX = 0,
  pivotY = 0,
): Mat2D {
  const cos = Math.cos(rotRad)
  const sin = Math.sin(rotRad)
  const a = cos * sx
  const b = sin * sx
  const c = -sin * sy
  const d = cos * sy
  out[0] = a
  out[1] = b
  out[2] = c
  out[3] = d
  out[4] = tx + pivotX - (a * pivotX + c * pivotY)
  out[5] = ty + pivotY - (b * pivotX + d * pivotY)
  return out
}

export function invertMat2D(out: Mat2D, m: Mat2D): boolean {
  const a = m[0]!
  const b = m[1]!
  const c = m[2]!
  const d = m[3]!
  const tx = m[4]!
  const ty = m[5]!
  const det = a * d - b * c
  if (Math.abs(det) < 1e-10) return false
  const inv = 1 / det
  out[0] = d * inv
  out[1] = -b * inv
  out[2] = -c * inv
  out[3] = a * inv
  out[4] = (c * ty - d * tx) * inv
  out[5] = (b * tx - a * ty) * inv
  return true
}

export function transformPoint(
  m: Mat2D,
  x: number,
  y: number,
  out: Float32Array,
  offset = 0,
): void {
  out[offset] = m[0]! * x + m[2]! * y + m[4]!
  out[offset + 1] = m[1]! * x + m[3]! * y + m[5]!
}

function hash1D(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123
  return s - Math.floor(s)
}

function valueNoise1D(x: number): number {
  const i = Math.floor(x)
  const f = x - i
  const u = f * f * (3 - 2 * f)
  const a = hash1D(i) * 2 - 1
  const b = hash1D(i + 1) * 2 - 1
  return a + (b - a) * u
}

export function fbm1D(t: number, seed = 0): number {
  const x = t + seed * 19.37
  return (
    valueNoise1D(x) * 0.58 +
    valueNoise1D(x * 2.07 + 7.13) * 0.28 +
    valueNoise1D(x * 4.19 + 13.41) * 0.14
  )
}
