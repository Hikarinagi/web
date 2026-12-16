import type {
  HitAreaRuntimeView,
  Live2DModelRuntimeView,
  Live2DModelSpec,
} from '../schema/types.js'
import { assertValidModelSpec } from '../schema/validate.js'
import { ArtMeshRuntime } from './artMesh.js'
import { DeformerGraph } from './deformer.js'
import { ParameterStore } from './parameterStore.js'
import { PartStore } from './partStore.js'

interface GlueRuntime {
  readonly meshAIndex: number
  readonly meshBIndex: number
  readonly vertexA: Int32Array
  readonly vertexB: Int32Array
  readonly weightA: Float32Array
  readonly weightB: Float32Array
}

export class Live2DModel implements Live2DModelRuntimeView {
  readonly spec: Live2DModelSpec
  readonly params: ParameterStore
  readonly parts: PartStore
  readonly deformers: DeformerGraph
  readonly meshes: readonly ArtMeshRuntime[]
  readonly drawOrderIndices: Int32Array
  readonly meshIndexById: ReadonlyMap<string, number>
  readonly hitAreas: readonly HitAreaRuntimeView[]
  private readonly glues: readonly GlueRuntime[]
  private readonly glueTouched: Uint8Array
  private readonly groupParamIndices = new Map<string, Int32Array>()
  private drawOrderInitialized = false

  constructor(rawSpec: Live2DModelSpec) {
    const spec = assertValidModelSpec(rawSpec)
    this.spec = spec
    this.params = new ParameterStore(spec.parameters)
    this.parts = new PartStore(spec.parts)
    this.deformers = new DeformerGraph(spec.deformers, this.params)

    const meshIndexById = new Map<string, number>()
    for (let i = 0; i < spec.meshes.length; i++) {
      meshIndexById.set(spec.meshes[i]!.id, i)
    }
    this.meshIndexById = meshIndexById

    const meshes: ArtMeshRuntime[] = []
    for (let i = 0; i < spec.meshes.length; i++) {
      const ms = spec.meshes[i]!
      const maskIds = ms.maskIds ?? []
      const maskIndices = new Int32Array(maskIds.length)
      for (let j = 0; j < maskIds.length; j++) {
        maskIndices[j] = meshIndexById.get(maskIds[j]!) ?? -1
      }
      meshes.push(
        new ArtMeshRuntime(ms, spec.textures, this.params, this.parts, this.deformers, maskIndices),
      )
    }

    for (const m of meshes) {
      for (let j = 0; j < m.maskIndices.length; j++) {
        const maskIdx = m.maskIndices[j]!
        if (maskIdx >= 0 && meshes[maskIdx]) {
          meshes[maskIdx]!.isMaskSource = true
        }
      }
    }

    const hitAreas: HitAreaRuntimeView[] = []
    for (const ha of spec.hitAreas ?? []) {
      const indices: number[] = []
      for (const mid of ha.meshIds) {
        const idx = meshIndexById.get(mid)
        if (idx !== undefined) {
          indices.push(idx)
          meshes[idx]!.isHitAreaTarget = true
        }
      }
      hitAreas.push({
        id: ha.id,
        name: ha.name,
        meshIndices: new Int32Array(indices),
      })
    }

    this.meshes = meshes
    this.hitAreas = hitAreas
    const glues: GlueRuntime[] = []
    for (const gs of spec.glues ?? []) {
      const idxA = meshIndexById.get(gs.meshA)
      const idxB = meshIndexById.get(gs.meshB)
      if (idxA === undefined || idxB === undefined || gs.bindings.length === 0) continue
      const n = gs.bindings.length
      const vA = new Int32Array(n)
      const vB = new Int32Array(n)
      const wA = new Float32Array(n)
      const wB = new Float32Array(n)
      for (let b = 0; b < n; b++) {
        const bind = gs.bindings[b]!
        vA[b] = bind.vertexA
        vB[b] = bind.vertexB
        wA[b] = bind.weightA
        wB[b] = bind.weightB
      }
      meshes[idxA]!.isGlueTarget = true
      meshes[idxB]!.isGlueTarget = true
      glues.push({
        meshAIndex: idxA,
        meshBIndex: idxB,
        vertexA: vA,
        vertexB: vB,
        weightA: wA,
        weightB: wB,
      })
    }
    this.glues = glues
    this.glueTouched = new Uint8Array(meshes.length)
    this.drawOrderIndices = new Int32Array(meshes.length)
    for (let i = 0; i < meshes.length; i++) {
      this.drawOrderIndices[i] = i
    }

    for (const grp of spec.groups ?? []) {
      if (grp.target !== 'Parameter') continue
      const resolved: number[] = []
      for (const pid of grp.ids) {
        const idx = this.params.indexOf(pid)
        if (idx >= 0) resolved.push(idx)
      }
      this.groupParamIndices.set(grp.name, new Int32Array(resolved))
    }

    this.update()
  }

  getGroupParams(groupName: string): Int32Array {
    return this.groupParamIndices.get(groupName) ?? EMPTY_INT32
  }

  saveParameters(): void {
    this.params.save()
    this.parts.save()
  }

  loadParameters(): void {
    this.params.load()
    this.parts.load()
  }

  reset(): void {
    this.params.reset()
    this.parts.reset()
    this.update()
  }

  update(): void {
    this.params.clampAll()
    const anyParamDirty = this.params.detectDirty()
    this.parts.updateEffective()
    const forceAll = !this.drawOrderInitialized
    if (anyParamDirty || forceAll) {
      this.deformers.evaluate(this.params, forceAll)
    } else {
      this.deformers.clearDirty()
    }

    const meshes = this.meshes
    let drawOrderChanged = forceAll
    for (let i = 0; i < meshes.length; i++) {
      if (meshes[i]!.evaluate(this.params, this.parts, this.deformers, forceAll)) {
        drawOrderChanged = true
      }
    }

    if (this.glues.length > 0) {
      let anyGlueActive = false
      let expanded = true
      while (expanded) {
        expanded = false
        for (let g = 0; g < this.glues.length; g++) {
          const glue = this.glues[g]!
          const mA = meshes[glue.meshAIndex]!
          const mB = meshes[glue.meshBIndex]!
          if (!mA.evaluatedThisFrame && !mB.evaluatedThisFrame) continue
          anyGlueActive = true
          if (!mA.evaluatedThisFrame) {
            mA.markGeometryDirty()
            mA.evaluate(this.params, this.parts, this.deformers, false)
            expanded = true
          }
          if (!mB.evaluatedThisFrame) {
            mB.markGeometryDirty()
            mB.evaluate(this.params, this.parts, this.deformers, false)
            expanded = true
          }
        }
      }
      if (anyGlueActive) {
        const touched = this.glueTouched
        touched.fill(0)
        for (let g = 0; g < this.glues.length; g++) {
          const glue = this.glues[g]!
          const mA = meshes[glue.meshAIndex]!
          const mB = meshes[glue.meshBIndex]!
          if (!mA.evaluatedThisFrame && !mB.evaluatedThisFrame) continue
          const posA = mA.deformedPositions
          const posB = mB.deformedPositions
          for (let b = 0; b < glue.vertexA.length; b++) {
            const wA = glue.weightA[b]!
            const wB = glue.weightB[b]!
            const total = wA + wB
            if (total <= 1e-6) continue
            const offA = glue.vertexA[b]! * 2
            const offB = glue.vertexB[b]! * 2
            const ax = posA[offA]!
            const ay = posA[offA + 1]!
            const bx = posB[offB]!
            const by = posB[offB + 1]!
            const tx = (ax * wA + bx * wB) / total
            const ty = (ay * wA + by * wB) / total
            const strength = total < 1 ? total : 1
            posA[offA] = ax + (tx - ax) * strength
            posA[offA + 1] = ay + (ty - ay) * strength
            posB[offB] = bx + (tx - bx) * strength
            posB[offB + 1] = by + (ty - by) * strength
          }
          touched[glue.meshAIndex] = 1
          touched[glue.meshBIndex] = 1
        }
        for (let i = 0; i < touched.length; i++) {
          if (touched[i] === 1) {
            const m = meshes[i]!
            m.recomputeBounds()
            m.bufferDirty = true
          }
        }
      }
    }

    if (drawOrderChanged) {
      const order = this.drawOrderIndices
      for (let i = 1; i < order.length; i++) {
        const keyIdx = order[i]!
        const keyOrder = meshes[keyIdx]!.liveDrawOrder
        let j = i - 1
        while (j >= 0 && meshes[order[j]!]!.liveDrawOrder > keyOrder) {
          order[j + 1] = order[j]!
          j--
        }
        order[j + 1] = keyIdx
      }
      this.drawOrderInitialized = true
    }
  }
}

const EMPTY_INT32 = new Int32Array(0)
