import { clamp } from '../math/filters.js'
import type { PartSpec } from '../schema/types.js'

export class PartStore {
  readonly count: number
  readonly ids: readonly string[]
  readonly opacities: Float32Array
  readonly savedOpacities: Float32Array
  readonly defaults: Float32Array
  readonly parentIndices: Int32Array
  readonly effectiveOpacities: Float32Array
  readonly topoOrder: Int32Array
  private readonly indexById = new Map<string, number>()

  constructor(specs: readonly PartSpec[]) {
    this.count = specs.length
    this.ids = specs.map(s => s.id)
    this.opacities = new Float32Array(this.count)
    this.savedOpacities = new Float32Array(this.count)
    this.defaults = new Float32Array(this.count)
    this.parentIndices = new Int32Array(this.count).fill(-1)
    this.effectiveOpacities = new Float32Array(this.count)
    this.topoOrder = new Int32Array(this.count)

    for (let i = 0; i < this.count; i++) {
      const s = specs[i]!
      this.indexById.set(s.id, i)
      const defOp = clamp(s.opacity ?? 1, 0, 1)
      this.defaults[i] = defOp
      this.opacities[i] = defOp
      this.savedOpacities[i] = defOp
    }

    for (let i = 0; i < this.count; i++) {
      const pid = specs[i]!.parentId
      if (pid !== undefined) {
        this.parentIndices[i] = this.indexById.get(pid) ?? -1
      }
    }

    const visited = new Uint8Array(this.count)
    let cursor = 0
    const visit = (idx: number): void => {
      if (visited[idx]) return
      visited[idx] = 1
      const p = this.parentIndices[idx]!
      if (p >= 0) visit(p)
      this.topoOrder[cursor++] = idx
    }
    for (let i = 0; i < this.count; i++) visit(i)

    this.updateEffective()
  }

  indexOf(id: string): number {
    return this.indexById.get(id) ?? -1
  }

  get(index: number): number {
    if (index < 0 || index >= this.count) return 1
    return this.opacities[index] ?? 1
  }

  getById(id: string): number {
    const idx = this.indexById.get(id)
    return idx === undefined ? 1 : (this.opacities[idx] ?? 1)
  }

  set(index: number, value: number, weight = 1): void {
    if (index < 0 || index >= this.count || !Number.isFinite(value)) return
    const next = weight >= 1 ? value : (this.opacities[index] ?? 1) * (1 - weight) + value * weight
    this.opacities[index] = clamp(next, 0, 1)
  }

  setById(id: string, value: number, weight = 1): void {
    const idx = this.indexById.get(id)
    if (idx !== undefined) this.set(idx, value, weight)
  }

  setPersistentById(id: string, value: number): void {
    const idx = this.indexById.get(id)
    if (idx === undefined || !Number.isFinite(value)) return
    const v = clamp(value, 0, 1)
    this.opacities[idx] = v
    this.savedOpacities[idx] = v
  }

  getEffective(index: number): number {
    if (index < 0 || index >= this.count) return 1
    return this.effectiveOpacities[index] ?? 1
  }

  updateEffective(): void {
    for (let t = 0; t < this.count; t++) {
      const idx = this.topoOrder[t]!
      const p = this.parentIndices[idx]!
      const local = this.opacities[idx] ?? 1
      this.effectiveOpacities[idx] = p >= 0 ? (this.effectiveOpacities[p] ?? 1) * local : local
    }
  }

  save(): void {
    this.savedOpacities.set(this.opacities)
  }

  load(): void {
    this.opacities.set(this.savedOpacities)
  }

  reset(): void {
    this.opacities.set(this.defaults)
    this.savedOpacities.set(this.defaults)
    this.updateEffective()
  }
}
