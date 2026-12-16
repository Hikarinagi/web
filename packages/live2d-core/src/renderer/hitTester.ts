import type {
  ArtMeshRuntimeView,
  HitTestResult,
  Live2DModelRuntimeView,
  RenderViewTransform,
} from '../schema/types.js'
import { sampleAlphaMask, type AlphaMaskBuffer } from './atlasLoader.js'

export interface ClientRectLike {
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
}

export interface CanvasProjectionPoint {
  readonly inside: boolean
  readonly canvasX: number
  readonly canvasY: number
}

export interface HitTestOptions {
  readonly alphaThreshold?: number
}

interface MeshHitSample {
  readonly u: number
  readonly v: number
}

const DEFAULT_ALPHA_THRESHOLD = 16

export function clientToCanvas(
  clientX: number,
  clientY: number,
  rect: ClientRectLike,
  canvasWidth: number,
  canvasHeight: number,
  view: RenderViewTransform,
): CanvasProjectionPoint {
  if (rect.width <= 0 || rect.height <= 0 || canvasWidth <= 0 || canvasHeight <= 0) {
    return { inside: false, canvasX: 0, canvasY: 0 }
  }
  const relX = (clientX - rect.left) / rect.width
  const relY = (clientY - rect.top) / rect.height
  const inside = relX >= 0 && relX <= 1 && relY >= 0 && relY <= 1

  const modelAspect = canvasWidth / canvasHeight
  const viewAspect = rect.width / rect.height
  const scaleX = viewAspect > modelAspect ? modelAspect / viewAspect : 1
  const scaleY = viewAspect > modelAspect ? 1 : viewAspect / modelAspect

  const zoom = Math.max(1e-4, view.zoom)
  const ndcX = relX * 2 - 1
  const ndcY = 1 - relY * 2
  const normX = (ndcX - view.panX) / (zoom * scaleX)
  const normY = -((ndcY - view.panY) / (zoom * scaleY))

  return {
    inside,
    canvasX: (normX + 1) * 0.5 * canvasWidth,
    canvasY: (normY + 1) * 0.5 * canvasHeight,
  }
}

function sampleMesh(mesh: ArtMeshRuntimeView, px: number, py: number): MeshHitSample | null {
  if (
    px < mesh.deformedMinX ||
    px > mesh.deformedMaxX ||
    py < mesh.deformedMinY ||
    py > mesh.deformedMaxY
  ) {
    return null
  }

  const pos = mesh.deformedPositions
  const uvs = mesh.uvs
  const idx = mesh.indices
  const eps = -1e-4

  for (let t = 0; t < idx.length; t += 3) {
    const i0 = (idx[t] ?? 0) * 2
    const i1 = (idx[t + 1] ?? 0) * 2
    const i2 = (idx[t + 2] ?? 0) * 2

    const x0 = pos[i0] ?? 0
    const y0 = pos[i0 + 1] ?? 0
    const x1 = pos[i1] ?? 0
    const y1 = pos[i1 + 1] ?? 0
    const x2 = pos[i2] ?? 0
    const y2 = pos[i2 + 1] ?? 0

    const tMinX = x0 < x1 ? (x0 < x2 ? x0 : x2) : x1 < x2 ? x1 : x2
    if (px < tMinX) continue
    const tMaxX = x0 > x1 ? (x0 > x2 ? x0 : x2) : x1 > x2 ? x1 : x2
    if (px > tMaxX) continue
    const tMinY = y0 < y1 ? (y0 < y2 ? y0 : y2) : y1 < y2 ? y1 : y2
    if (py < tMinY) continue
    const tMaxY = y0 > y1 ? (y0 > y2 ? y0 : y2) : y1 > y2 ? y1 : y2
    if (py > tMaxY) continue

    const denom = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)
    if (Math.abs(denom) < 1e-6) continue
    const inv = 1 / denom
    const w0 = ((y1 - y2) * (px - x2) + (x2 - x1) * (py - y2)) * inv
    if (w0 < eps) continue
    const w1 = ((y2 - y0) * (px - x2) + (x0 - x2) * (py - y2)) * inv
    if (w1 < eps) continue
    const w2 = 1 - w0 - w1
    if (w2 < eps) continue

    return {
      u: w0 * (uvs[i0] ?? 0) + w1 * (uvs[i1] ?? 0) + w2 * (uvs[i2] ?? 0),
      v: w0 * (uvs[i0 + 1] ?? 0) + w1 * (uvs[i1 + 1] ?? 0) + w2 * (uvs[i2 + 1] ?? 0),
    }
  }

  return null
}

function passesMasks(
  mesh: ArtMeshRuntimeView,
  meshes: readonly ArtMeshRuntimeView[],
  alphaMasks: readonly (AlphaMaskBuffer | null)[],
  px: number,
  py: number,
  threshold: number,
): boolean {
  if (mesh.maskIndices.length === 0) return true

  let insideAnyMask = false
  for (let i = 0; i < mesh.maskIndices.length; i++) {
    const mIdx = mesh.maskIndices[i]!
    const maskMesh = meshes[mIdx]
    if (!maskMesh) continue
    const hit = sampleMesh(maskMesh, px, py)
    if (!hit) continue
    const buf = alphaMasks[maskMesh.textureIndex] ?? null
    if (sampleAlphaMask(buf, hit.u, hit.v) > threshold) {
      insideAnyMask = true
      break
    }
  }

  return mesh.invertMask ? !insideAnyMask : insideAnyMask
}

export function hitTestModel(
  canvasX: number,
  canvasY: number,
  model: Live2DModelRuntimeView,
  alphaMasks: readonly (AlphaMaskBuffer | null)[],
  options?: HitTestOptions,
): HitTestResult {
  const threshold = options?.alphaThreshold ?? DEFAULT_ALPHA_THRESHOLD
  const meshes = model.meshes
  const order = model.drawOrderIndices

  for (const area of model.hitAreas) {
    for (let i = 0; i < area.meshIndices.length; i++) {
      const mIdx = area.meshIndices[i]!
      const mesh = meshes[mIdx]
      if (!mesh) continue
      const hit = sampleMesh(mesh, canvasX, canvasY)
      if (!hit) continue

      if (mesh.baseOpacity > 0.02) {
        if (mesh.liveOpacity <= 0.02) continue
        if (!passesMasks(mesh, meshes, alphaMasks, canvasX, canvasY, threshold)) continue
        const buf = alphaMasks[mesh.textureIndex] ?? null
        const alpha = sampleAlphaMask(buf, hit.u, hit.v) * mesh.liveOpacity
        if (alpha <= threshold) continue
      }

      return {
        hit: true,
        hitAreaId: area.id,
        hitAreaName: area.name,
        meshId: mesh.spec.id,
        canvasX,
        canvasY,
      }
    }
  }

  for (let o = order.length - 1; o >= 0; o--) {
    const mIdx = order[o]!
    const mesh = meshes[mIdx]
    if (!mesh || mesh.liveOpacity <= 0.02) continue

    const hit = sampleMesh(mesh, canvasX, canvasY)
    if (!hit) continue
    if (!passesMasks(mesh, meshes, alphaMasks, canvasX, canvasY, threshold)) continue

    const buf = alphaMasks[mesh.textureIndex] ?? null
    const alpha = sampleAlphaMask(buf, hit.u, hit.v) * mesh.liveOpacity
    if (alpha > threshold) {
      return {
        hit: true,
        hitAreaId: null,
        hitAreaName: null,
        meshId: mesh.spec.id,
        canvasX,
        canvasY,
      }
    }
  }

  return {
    hit: false,
    hitAreaId: null,
    hitAreaName: null,
    meshId: null,
    canvasX,
    canvasY,
  }
}
