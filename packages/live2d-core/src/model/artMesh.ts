import { clamp } from '../math/filters.js'
import type {
  ArtMeshRuntimeView,
  ArtMeshSpec,
  PartBlendMode,
  TexturePageSpec,
} from '../schema/types.js'
import type { DeformerGraph } from './deformer.js'
import { KeyformTable } from './keyform.js'
import type { ParameterStore } from './parameterStore.js'
import type { PartStore } from './partStore.js'

function buildMeshGeometry(
  spec: ArtMeshSpec,
  texture: TexturePageSpec | undefined,
): {
  basePositions: Float32Array
  uvs: Float32Array
  indices: Uint16Array
} {
  if (spec.vertices && spec.uvs && spec.indices) {
    return {
      basePositions: new Float32Array(spec.vertices),
      uvs: new Float32Array(spec.uvs),
      indices: new Uint16Array(spec.indices),
    }
  }

  const cols = Math.max(1, spec.meshCols ?? 1)
  const rows = Math.max(1, spec.meshRows ?? 1)
  const b = spec.bounds!
  const ar = spec.atlasRect!
  const texW = Math.max(1, texture?.width ?? 1)
  const texH = Math.max(1, texture?.height ?? 1)
  const u0 = ar.x / texW
  const v0 = ar.y / texH
  const u1 = (ar.x + ar.w) / texW
  const v1 = (ar.y + ar.h) / texH

  const vertCount = (cols + 1) * (rows + 1)
  const basePositions = new Float32Array(vertCount * 2)
  const uvs = new Float32Array(vertCount * 2)

  let vi = 0
  for (let r = 0; r <= rows; r++) {
    const lv = r / rows
    const py = b.y + lv * b.h
    const av = v0 + lv * (v1 - v0)
    for (let c = 0; c <= cols; c++) {
      const lu = c / cols
      basePositions[vi] = b.x + lu * b.w
      basePositions[vi + 1] = py
      uvs[vi] = u0 + lu * (u1 - u0)
      uvs[vi + 1] = av
      vi += 2
    }
  }

  const indices = new Uint16Array(rows * cols * 6)
  let ii = 0
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const tl = r * (cols + 1) + c
      const tr = tl + 1
      const bl = tl + (cols + 1)
      const br = bl + 1
      indices[ii++] = tl
      indices[ii++] = bl
      indices[ii++] = tr
      indices[ii++] = tr
      indices[ii++] = bl
      indices[ii++] = br
    }
  }

  return { basePositions, uvs, indices }
}

export class ArtMeshRuntime implements ArtMeshRuntimeView {
  readonly spec: ArtMeshSpec
  readonly textureIndex: number
  readonly vertexCount: number
  readonly basePositions: Float32Array
  readonly localScratch: Float32Array
  readonly deformedPositions: Float32Array
  readonly uvs: Float32Array
  readonly indices: Uint16Array
  readonly uvMinU: number
  readonly uvMinV: number
  readonly uvMaxU: number
  readonly uvMaxV: number
  readonly partIndex: number
  readonly parentDeformerIndex: number
  readonly maskIndices: Int32Array
  readonly invertMask: boolean
  readonly blendMode: PartBlendMode
  readonly culling: boolean
  readonly multiplyColor: Float32Array
  readonly screenColor: Float32Array
  readonly baseOpacity: number
  readonly baseDrawOrder: number

  private readonly vertexKeyforms: KeyformTable | null
  private readonly vertexBlendShapes: readonly KeyformTable[]
  private readonly opacityKeyforms: KeyformTable | null
  private readonly drawOrderKeyforms: KeyformTable | null
  private readonly multiplyColorKeyforms: KeyformTable | null
  private readonly screenColorKeyforms: KeyformTable | null
  private readonly skinBones: Int32Array | null
  private readonly skinRowOffsets: Int32Array | null
  private readonly skinSlots: Int32Array | null
  private readonly skinWeights: Float32Array | null
  private readonly skinPtScratch = new Float32Array(2)
  private geometryDirty = true

  isMaskSource = false
  isHitAreaTarget = false
  isGlueTarget = false
  evaluatedThisFrame = false
  mirrored = false
  liveOpacity: number
  liveDrawOrder: number
  deformedMinX = 0
  deformedMinY = 0
  deformedMaxX = 0
  deformedMaxY = 0
  bufferDirty = true

  constructor(
    spec: ArtMeshSpec,
    textures: readonly TexturePageSpec[],
    params: ParameterStore,
    parts: PartStore,
    deformers: DeformerGraph,
    maskIndices: Int32Array,
  ) {
    this.spec = spec
    this.textureIndex = spec.textureIndex
    const tex = textures[spec.textureIndex]
    const geom = buildMeshGeometry(spec, tex)

    this.basePositions = geom.basePositions
    this.vertexCount = geom.basePositions.length / 2
    this.localScratch = new Float32Array(geom.basePositions.length)
    this.deformedPositions = new Float32Array(geom.basePositions)
    this.uvs = geom.uvs
    this.indices = geom.indices

    let minU = Infinity
    let minV = Infinity
    let maxU = -Infinity
    let maxV = -Infinity
    for (let i = 0; i < this.uvs.length; i += 2) {
      const u = this.uvs[i]!
      const v = this.uvs[i + 1]!
      if (u < minU) minU = u
      if (u > maxU) maxU = u
      if (v < minV) minV = v
      if (v > maxV) maxV = v
    }
    const halfU = 0.5 / Math.max(1, tex?.width ?? 1)
    const halfV = 0.5 / Math.max(1, tex?.height ?? 1)
    if (Number.isFinite(minU) && Number.isFinite(maxU)) {
      if (minU + halfU <= maxU - halfU) {
        this.uvMinU = minU + halfU
        this.uvMaxU = maxU - halfU
      } else {
        const midU = (minU + maxU) * 0.5
        this.uvMinU = midU
        this.uvMaxU = midU
      }
    } else {
      this.uvMinU = 0
      this.uvMaxU = 1
    }
    if (Number.isFinite(minV) && Number.isFinite(maxV)) {
      if (minV + halfV <= maxV - halfV) {
        this.uvMinV = minV + halfV
        this.uvMaxV = maxV - halfV
      } else {
        const midV = (minV + maxV) * 0.5
        this.uvMinV = midV
        this.uvMaxV = midV
      }
    } else {
      this.uvMinV = 0
      this.uvMaxV = 1
    }

    this.partIndex = spec.partId !== undefined ? parts.indexOf(spec.partId) : -1
    this.parentDeformerIndex =
      spec.parentDeformerId !== undefined ? deformers.indexOf(spec.parentDeformerId) : -1
    this.maskIndices = maskIndices
    this.invertMask = spec.invertMask ?? false
    this.blendMode = spec.blendMode ?? 'normal'
    this.culling = spec.culling ?? false
    this.baseOpacity = clamp(spec.opacity ?? 1, 0, 1)
    this.baseDrawOrder = spec.drawOrder ?? 0

    const mc = spec.multiplyColor
    this.multiplyColor = new Float32Array([mc?.[0] ?? 1, mc?.[1] ?? 1, mc?.[2] ?? 1, mc?.[3] ?? 1])
    const sc = spec.screenColor
    this.screenColor = new Float32Array([sc?.[0] ?? 0, sc?.[1] ?? 0, sc?.[2] ?? 0, sc?.[3] ?? 1])

    this.vertexKeyforms =
      spec.vertexAxes && spec.vertexAxes.length > 0 && spec.vertexKeyforms?.length
        ? KeyformTable.fromVectors(
            spec.vertexAxes,
            spec.vertexKeyforms,
            this.vertexCount * 2,
            params,
          )
        : null
    this.vertexBlendShapes = (spec.vertexBlendShapes ?? [])
      .filter(bs => bs.axes.length > 0 && bs.keyforms.length > 0)
      .map(bs => KeyformTable.fromVectors(bs.axes, bs.keyforms, this.vertexCount * 2, params))
    this.opacityKeyforms =
      spec.opacityAxes && spec.opacityAxes.length > 0 && spec.opacityKeyforms?.length
        ? KeyformTable.fromScalars(spec.opacityAxes, spec.opacityKeyforms, params)
        : null
    this.drawOrderKeyforms =
      spec.drawOrderAxes && spec.drawOrderAxes.length > 0 && spec.drawOrderKeyforms?.length
        ? KeyformTable.fromScalars(spec.drawOrderAxes, spec.drawOrderKeyforms, params)
        : null
    this.multiplyColorKeyforms =
      spec.multiplyColorAxes &&
      spec.multiplyColorAxes.length > 0 &&
      spec.multiplyColorKeyforms?.length
        ? KeyformTable.fromVectors(spec.multiplyColorAxes, spec.multiplyColorKeyforms, 4, params)
        : null
    this.screenColorKeyforms =
      spec.screenColorAxes && spec.screenColorAxes.length > 0 && spec.screenColorKeyforms?.length
        ? KeyformTable.fromVectors(spec.screenColorAxes, spec.screenColorKeyforms, 4, params)
        : null

    if (spec.skinning && spec.skinning.deformerIds.length > 0) {
      const bones = new Int32Array(spec.skinning.deformerIds.length)
      for (let b = 0; b < bones.length; b++) {
        bones[b] = deformers.indexOf(spec.skinning.deformerIds[b]!)
      }
      const rowOffsets = new Int32Array(this.vertexCount + 1)
      let totalPairs = 0
      for (let v = 0; v < this.vertexCount; v++) {
        rowOffsets[v] = totalPairs
        totalPairs += spec.skinning.weights[v]?.length ?? 0
      }
      rowOffsets[this.vertexCount] = totalPairs
      const slots = new Int32Array(totalPairs)
      const weights = new Float32Array(totalPairs)
      let ptr = 0
      for (let v = 0; v < this.vertexCount; v++) {
        const row = spec.skinning.weights[v] ?? []
        let sum = 0
        for (let k = 0; k < row.length; k++) sum += row[k]![1]
        const inv = sum > 1e-6 ? 1 / sum : 0
        for (let k = 0; k < row.length; k++) {
          slots[ptr] = row[k]![0]
          weights[ptr] = row[k]![1] * inv
          ptr++
        }
      }
      this.skinBones = bones
      this.skinRowOffsets = rowOffsets
      this.skinSlots = slots
      this.skinWeights = weights
    } else {
      this.skinBones = null
      this.skinRowOffsets = null
      this.skinSlots = null
      this.skinWeights = null
    }

    this.liveOpacity = this.baseOpacity
    this.liveDrawOrder = this.baseDrawOrder
    this.recomputeBounds()
  }

  markGeometryDirty(): void {
    this.geometryDirty = true
  }

  evaluate(
    params: ParameterStore,
    parts: PartStore,
    deformers: DeformerGraph,
    forceAll = false,
  ): boolean {
    const dirtyFlags = params.dirtyFlags
    const partAlpha = this.partIndex >= 0 ? parts.getEffective(this.partIndex) : 1
    const keyOpacity = this.opacityKeyforms
      ? clamp(this.opacityKeyforms.evalScalar(params), 0, 1)
      : 1
    this.liveOpacity = clamp(this.baseOpacity * partAlpha * keyOpacity, 0, 1)

    const prevDrawOrder = this.liveDrawOrder
    this.liveDrawOrder = this.drawOrderKeyforms
      ? this.drawOrderKeyforms.evalScalar(params)
      : this.baseDrawOrder
    const drawOrderChanged = Math.abs(this.liveDrawOrder - prevDrawOrder) > 1e-6

    if (
      this.multiplyColorKeyforms &&
      (forceAll || this.multiplyColorKeyforms.hasDirtyParam(dirtyFlags))
    ) {
      this.multiplyColorKeyforms.evalInto(params, this.multiplyColor, false)
      for (let c = 0; c < 4; c++) this.multiplyColor[c] = clamp(this.multiplyColor[c]!, 0, 1)
    }

    if (
      this.screenColorKeyforms &&
      (forceAll || this.screenColorKeyforms.hasDirtyParam(dirtyFlags))
    ) {
      this.screenColorKeyforms.evalInto(params, this.screenColor, false)
      for (let c = 0; c < 4; c++) this.screenColor[c] = clamp(this.screenColor[c]!, 0, 1)
    }

    this.evaluatedThisFrame = false
    if (
      forceAll ||
      (this.parentDeformerIndex >= 0 && deformers.isNodeDirty(this.parentDeformerIndex)) ||
      (this.vertexKeyforms !== null && this.vertexKeyforms.hasDirtyParam(dirtyFlags))
    ) {
      this.geometryDirty = true
    } else if (!this.geometryDirty && this.skinBones !== null) {
      for (let b = 0; b < this.skinBones.length; b++) {
        if (deformers.isNodeDirty(this.skinBones[b]!)) {
          this.geometryDirty = true
          break
        }
      }
    }
    if (!this.geometryDirty && this.vertexBlendShapes.length > 0) {
      for (let b = 0; b < this.vertexBlendShapes.length; b++) {
        if (this.vertexBlendShapes[b]!.hasDirtyParam(dirtyFlags)) {
          this.geometryDirty = true
          break
        }
      }
    }

    if (
      this.liveOpacity <= 1e-4 &&
      !this.isMaskSource &&
      !this.isHitAreaTarget &&
      !this.isGlueTarget
    ) {
      return drawOrderChanged
    }

    if (!this.geometryDirty) {
      return drawOrderChanged
    }

    let src = this.basePositions
    if (this.vertexKeyforms || this.vertexBlendShapes.length > 0) {
      this.localScratch.set(this.basePositions)
      if (this.vertexKeyforms) {
        this.vertexKeyforms.evalInto(params, this.localScratch, true)
      }
      for (let b = 0; b < this.vertexBlendShapes.length; b++) {
        this.vertexBlendShapes[b]!.evalInto(params, this.localScratch, true)
      }
      src = this.localScratch
    }

    if (this.skinBones && this.skinRowOffsets && this.skinSlots && this.skinWeights) {
      const dst = this.deformedPositions
      const bones = this.skinBones
      const offsets = this.skinRowOffsets
      const slots = this.skinSlots
      const weights = this.skinWeights
      const pt = this.skinPtScratch
      let mirroredWeight = 0
      let totalMirroredCheck = 0
      for (let b = 0; b < bones.length; b++) {
        if (deformers.isMirrored(bones[b]!)) mirroredWeight++
        totalMirroredCheck++
      }
      this.mirrored = totalMirroredCheck > 0 && mirroredWeight * 2 > totalMirroredCheck

      for (let v = 0; v < this.vertexCount; v++) {
        const start = offsets[v]!
        const end = offsets[v + 1]!
        const lx = src[v * 2]!
        const ly = src[v * 2 + 1]!
        if (start >= end) {
          dst[v * 2] = lx
          dst[v * 2 + 1] = ly
          continue
        }
        let ox = 0
        let oy = 0
        for (let k = start; k < end; k++) {
          const w = weights[k]!
          if (w <= 0) continue
          deformers.evalPoint(bones[slots[k]!]!, lx, ly, pt, 0)
          ox += pt[0]! * w
          oy += pt[1]! * w
        }
        dst[v * 2] = ox
        dst[v * 2 + 1] = oy
      }
    } else if (this.parentDeformerIndex >= 0) {
      deformers.transformMesh(
        this.parentDeformerIndex,
        src,
        this.deformedPositions,
        this.vertexCount,
      )
      this.mirrored = deformers.isMirrored(this.parentDeformerIndex)
    } else {
      this.deformedPositions.set(src)
      this.mirrored = false
    }

    this.recomputeBounds()
    this.geometryDirty = false
    this.evaluatedThisFrame = true
    this.bufferDirty = true
    return drawOrderChanged
  }

  recomputeBounds(): void {
    const pos = this.deformedPositions
    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    for (let i = 0; i < pos.length; i += 2) {
      const x = pos[i]!
      const y = pos[i + 1]!
      if (x < minX) minX = x
      if (x > maxX) maxX = x
      if (y < minY) minY = y
      if (y > maxY) maxY = y
    }
    this.deformedMinX = Number.isFinite(minX) ? minX : 0
    this.deformedMinY = Number.isFinite(minY) ? minY : 0
    this.deformedMaxX = Number.isFinite(maxX) ? maxX : 0
    this.deformedMaxY = Number.isFinite(maxY) ? maxY : 0
  }
}
