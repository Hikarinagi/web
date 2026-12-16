import type { ParameterSpec } from '../schema/types.js'

export class ParameterStore {
  readonly count: number
  readonly ids: readonly string[]
  readonly values: Float32Array
  readonly savedValues: Float32Array
  readonly defaults: Float32Array
  readonly mins: Float32Array
  readonly maxs: Float32Array
  readonly repeats: Uint8Array
  readonly dirtyFlags: Uint8Array
  private readonly lastEvaluated: Float32Array
  private readonly indexById = new Map<string, number>()

  constructor(specs: readonly ParameterSpec[]) {
    this.count = specs.length
    this.ids = specs.map(s => s.id)
    this.values = new Float32Array(this.count)
    this.savedValues = new Float32Array(this.count)
    this.defaults = new Float32Array(this.count)
    this.mins = new Float32Array(this.count)
    this.maxs = new Float32Array(this.count)
    this.repeats = new Uint8Array(this.count)
    this.dirtyFlags = new Uint8Array(this.count).fill(1)
    this.lastEvaluated = new Float32Array(this.count).fill(Number.NaN)

    for (let i = 0; i < this.count; i++) {
      const s = specs[i]!
      this.indexById.set(s.id, i)
      this.mins[i] = s.min
      this.maxs[i] = s.max
      this.repeats[i] = s.repeat ? 1 : 0
      const defVal = this.clampValue(i, s.defaultValue)
      this.defaults[i] = defVal
      this.values[i] = defVal
      this.savedValues[i] = defVal
    }
  }

  indexOf(id: string): number {
    return this.indexById.get(id) ?? -1
  }

  has(id: string): boolean {
    return this.indexById.has(id)
  }

  get(index: number): number {
    if (index < 0 || index >= this.count) return 0
    return this.values[index] ?? 0
  }

  getById(id: string): number {
    const idx = this.indexById.get(id)
    return idx === undefined ? 0 : (this.values[idx] ?? 0)
  }

  set(index: number, value: number, weight = 1): void {
    if (index < 0 || index >= this.count || !Number.isFinite(value)) return
    const next = weight >= 1 ? value : (this.values[index] ?? 0) * (1 - weight) + value * weight
    this.values[index] = this.clampValue(index, next)
  }

  setById(id: string, value: number, weight = 1): void {
    const idx = this.indexById.get(id)
    if (idx !== undefined) this.set(idx, value, weight)
  }

  add(index: number, delta: number, weight = 1): void {
    if (index < 0 || index >= this.count || !Number.isFinite(delta)) return
    const next = (this.values[index] ?? 0) + delta * weight
    this.values[index] = this.clampValue(index, next)
  }

  addById(id: string, delta: number, weight = 1): void {
    const idx = this.indexById.get(id)
    if (idx !== undefined) this.add(idx, delta, weight)
  }

  multiply(index: number, factor: number, weight = 1): void {
    if (index < 0 || index >= this.count || !Number.isFinite(factor)) return
    const mult = 1 + (factor - 1) * weight
    const next = (this.values[index] ?? 0) * mult
    this.values[index] = this.clampValue(index, next)
  }

  multiplyById(id: string, factor: number, weight = 1): void {
    const idx = this.indexById.get(id)
    if (idx !== undefined) this.multiply(idx, factor, weight)
  }

  save(): void {
    this.savedValues.set(this.values)
  }

  load(): void {
    this.values.set(this.savedValues)
  }

  reset(): void {
    this.values.set(this.defaults)
    this.savedValues.set(this.defaults)
    this.lastEvaluated.fill(Number.NaN)
    this.dirtyFlags.fill(1)
  }

  detectDirty(): boolean {
    let any = false
    for (let i = 0; i < this.count; i++) {
      const cur = this.values[i]!
      const prev = this.lastEvaluated[i]!
      if (Number.isNaN(prev) || Math.abs(cur - prev) > 1e-6) {
        this.dirtyFlags[i] = 1
        this.lastEvaluated[i] = cur
        any = true
      } else {
        this.dirtyFlags[i] = 0
      }
    }
    return any
  }

  clampAll(): void {
    for (let i = 0; i < this.count; i++) {
      this.values[i] = this.clampValue(i, this.values[i] ?? 0)
    }
  }

  private clampValue(index: number, value: number): number {
    const min = this.mins[index] ?? 0
    const max = this.maxs[index] ?? 0
    if (!Number.isFinite(value)) return this.defaults[index] ?? min
    if (this.repeats[index] === 1 && max > min) {
      const span = max - min
      let v = ((((value - min) % span) + span) % span) + min
      if (v > max) v = max
      return v
    }
    return value < min ? min : value > max ? max : value
  }
}
