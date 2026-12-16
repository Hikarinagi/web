import type { ParamAxisSpec } from '../schema/types.js'
import type { ParameterStore } from './parameterStore.js'

export class KeyformTable {
  readonly axisCount: number
  readonly stride: number
  readonly keyformCount: number

  private readonly axisParamIdx: Int32Array
  private readonly axisKeyOffset: Int32Array
  private readonly axisKeyCount: Int32Array
  private readonly axisStride: Int32Array
  private readonly allKeys: Float32Array
  private readonly data: Float32Array

  private readonly loIdx: Int32Array
  private readonly hiIdx: Int32Array
  private readonly frac: Float32Array

  constructor(
    axes: readonly ParamAxisSpec[],
    flatData: Float32Array,
    stride: number,
    params: ParameterStore,
  ) {
    this.axisCount = axes.length
    this.stride = stride

    let totalKeys = 0
    let count = 1
    for (let i = 0; i < axes.length; i++) {
      const len = axes[i]!.keys.length
      totalKeys += len
      count *= len
    }
    this.keyformCount = count
    this.data = flatData

    this.axisParamIdx = new Int32Array(this.axisCount)
    this.axisKeyOffset = new Int32Array(this.axisCount)
    this.axisKeyCount = new Int32Array(this.axisCount)
    this.axisStride = new Int32Array(this.axisCount)
    this.allKeys = new Float32Array(totalKeys)
    this.loIdx = new Int32Array(this.axisCount)
    this.hiIdx = new Int32Array(this.axisCount)
    this.frac = new Float32Array(this.axisCount)

    let kOff = 0
    for (let i = 0; i < this.axisCount; i++) {
      const axis = axes[i]!
      this.axisParamIdx[i] = params.indexOf(axis.paramId)
      this.axisKeyOffset[i] = kOff
      this.axisKeyCount[i] = axis.keys.length
      for (let k = 0; k < axis.keys.length; k++) {
        this.allKeys[kOff + k] = axis.keys[k]!
      }
      kOff += axis.keys.length
    }

    let s = 1
    for (let i = this.axisCount - 1; i >= 0; i--) {
      this.axisStride[i] = s
      s *= this.axisKeyCount[i]!
    }
  }

  static fromVectors(
    axes: readonly ParamAxisSpec[],
    vectors: readonly (readonly number[])[],
    stride: number,
    params: ParameterStore,
  ): KeyformTable {
    const flat = new Float32Array(vectors.length * stride)
    for (let k = 0; k < vectors.length; k++) {
      const vec = vectors[k]!
      const base = k * stride
      for (let j = 0; j < stride; j++) {
        flat[base + j] = vec[j] ?? 0
      }
    }
    return new KeyformTable(axes, flat, stride, params)
  }

  static fromScalars(
    axes: readonly ParamAxisSpec[],
    scalars: readonly number[],
    params: ParameterStore,
  ): KeyformTable {
    const flat = new Float32Array(scalars.length)
    for (let k = 0; k < scalars.length; k++) {
      flat[k] = scalars[k] ?? 0
    }
    return new KeyformTable(axes, flat, 1, params)
  }

  hasDirtyParam(dirtyFlags: Uint8Array): boolean {
    for (let a = 0; a < this.axisCount; a++) {
      const pIdx = this.axisParamIdx[a]!
      if (pIdx >= 0 && dirtyFlags[pIdx] === 1) return true
    }
    return false
  }

  private resolveBrackets(params: ParameterStore): void {
    const keys = this.allKeys
    for (let a = 0; a < this.axisCount; a++) {
      const pIdx = this.axisParamIdx[a]!
      const val = pIdx >= 0 ? params.get(pIdx) : 0
      const off = this.axisKeyOffset[a]!
      const count = this.axisKeyCount[a]!

      if (count <= 1 || val <= keys[off]!) {
        this.loIdx[a] = 0
        this.hiIdx[a] = 0
        this.frac[a] = 0
        continue
      }
      const last = count - 1
      if (val >= keys[off + last]!) {
        this.loIdx[a] = last
        this.hiIdx[a] = last
        this.frac[a] = 0
        continue
      }

      let lo = 0
      let hi = last
      while (hi - lo > 1) {
        const mid = (lo + hi) >>> 1
        if (keys[off + mid]! <= val) lo = mid
        else hi = mid
      }
      const k0 = keys[off + lo]!
      const k1 = keys[off + hi]!
      const span = k1 - k0
      this.loIdx[a] = lo
      this.hiIdx[a] = hi
      this.frac[a] = span > 1e-8 ? (val - k0) / span : 0
    }
  }

  evalScalar(params: ParameterStore): number {
    if (this.keyformCount === 0) return 0
    if (this.axisCount === 0) return this.data[0] ?? 0
    this.resolveBrackets(params)

    const d = this.data
    if (this.axisCount === 1) {
      const t = this.frac[0]!
      const v0 = d[this.loIdx[0]!] ?? 0
      if (t <= 0) return v0
      const v1 = d[this.hiIdx[0]!] ?? 0
      return v0 + (v1 - v0) * t
    }

    if (this.axisCount === 2) {
      const s0 = this.axisStride[0]!
      const l0 = this.loIdx[0]! * s0
      const h0 = this.hiIdx[0]! * s0
      const l1 = this.loIdx[1]!
      const h1 = this.hiIdx[1]!
      const t0 = this.frac[0]!
      const t1 = this.frac[1]!
      const a = (d[l0 + l1] ?? 0) + ((d[l0 + h1] ?? 0) - (d[l0 + l1] ?? 0)) * t1
      const b = (d[h0 + l1] ?? 0) + ((d[h0 + h1] ?? 0) - (d[h0 + l1] ?? 0)) * t1
      return a + (b - a) * t0
    }

    let acc = 0
    const corners = 1 << this.axisCount
    for (let mask = 0; mask < corners; mask++) {
      let w = 1
      let idx = 0
      for (let a = 0; a < this.axisCount; a++) {
        const t = this.frac[a]!
        if ((mask & (1 << a)) !== 0) {
          w *= t
          idx += this.hiIdx[a]! * this.axisStride[a]!
        } else {
          w *= 1 - t
          idx += this.loIdx[a]! * this.axisStride[a]!
        }
        if (w === 0) break
      }
      if (w !== 0) acc += w * (d[idx] ?? 0)
    }
    return acc
  }

  evalInto(params: ParameterStore, out: Float32Array, additive = false): void {
    const stride = this.stride
    if (this.keyformCount === 0) {
      if (!additive) out.fill(0, 0, stride)
      return
    }
    const d = this.data

    if (this.axisCount === 0) {
      if (additive) {
        for (let i = 0; i < stride; i++) out[i] = (out[i] ?? 0) + (d[i] ?? 0)
      } else {
        for (let i = 0; i < stride; i++) out[i] = d[i] ?? 0
      }
      return
    }

    this.resolveBrackets(params)

    if (this.axisCount === 1) {
      const o0 = this.loIdx[0]! * stride
      const t = this.frac[0]!
      if (t <= 0) {
        if (additive) {
          for (let i = 0; i < stride; i++) out[i] = (out[i] ?? 0) + (d[o0 + i] ?? 0)
        } else {
          for (let i = 0; i < stride; i++) out[i] = d[o0 + i] ?? 0
        }
        return
      }
      const o1 = this.hiIdx[0]! * stride
      const w0 = 1 - t
      if (additive) {
        for (let i = 0; i < stride; i++) {
          out[i] = (out[i] ?? 0) + (d[o0 + i] ?? 0) * w0 + (d[o1 + i] ?? 0) * t
        }
      } else {
        for (let i = 0; i < stride; i++) {
          out[i] = (d[o0 + i] ?? 0) * w0 + (d[o1 + i] ?? 0) * t
        }
      }
      return
    }

    if (this.axisCount === 2) {
      const s0 = this.axisStride[0]!
      const l0 = this.loIdx[0]! * s0
      const h0 = this.hiIdx[0]! * s0
      const l1 = this.loIdx[1]!
      const h1 = this.hiIdx[1]!
      const t0 = this.frac[0]!
      const t1 = this.frac[1]!
      const u0 = 1 - t0
      const u1 = 1 - t1
      const w00 = u0 * u1
      const w01 = u0 * t1
      const w10 = t0 * u1
      const w11 = t0 * t1
      const o00 = (l0 + l1) * stride
      const o01 = (l0 + h1) * stride
      const o10 = (h0 + l1) * stride
      const o11 = (h0 + h1) * stride

      if (additive) {
        for (let i = 0; i < stride; i++) {
          out[i] =
            (out[i] ?? 0) +
            (d[o00 + i] ?? 0) * w00 +
            (d[o01 + i] ?? 0) * w01 +
            (d[o10 + i] ?? 0) * w10 +
            (d[o11 + i] ?? 0) * w11
        }
      } else {
        for (let i = 0; i < stride; i++) {
          out[i] =
            (d[o00 + i] ?? 0) * w00 +
            (d[o01 + i] ?? 0) * w01 +
            (d[o10 + i] ?? 0) * w10 +
            (d[o11 + i] ?? 0) * w11
        }
      }
      return
    }

    if (!additive) out.fill(0, 0, stride)
    const corners = 1 << this.axisCount
    for (let mask = 0; mask < corners; mask++) {
      let w = 1
      let idx = 0
      for (let a = 0; a < this.axisCount; a++) {
        const t = this.frac[a]!
        if ((mask & (1 << a)) !== 0) {
          w *= t
          idx += this.hiIdx[a]! * this.axisStride[a]!
        } else {
          w *= 1 - t
          idx += this.loIdx[a]! * this.axisStride[a]!
        }
        if (w === 0) break
      }
      if (w === 0) continue
      const off = idx * stride
      for (let i = 0; i < stride; i++) {
        out[i] = (out[i] ?? 0) + (d[off + i] ?? 0) * w
      }
    }
  }
}
