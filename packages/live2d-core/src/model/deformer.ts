import { createMat2D, fromTransform2D, multiplyMat2D, type Mat2D } from '../math/matrix.js'
import type { DeformerSpec, RotationDeformerSpec, WarpDeformerSpec } from '../schema/types.js'
import { KeyformTable } from './keyform.js'
import type { ParameterStore } from './parameterStore.js'

const DEG_TO_RAD = Math.PI / 180

interface RotationNodeRuntime {
  readonly kind: 'rotation'
  readonly id: string
  readonly parentIndex: number
  readonly originX: number
  readonly originY: number
  readonly baseAngle: number
  readonly baseScaleX: number
  readonly baseScaleY: number
  readonly reflectX: number
  readonly reflectY: number
  readonly keyforms: KeyformTable | null
  readonly blendShapes: readonly KeyformTable[]
  readonly localMat: Mat2D
  readonly worldMat: Mat2D
  mirrored: boolean
}

interface WarpNodeRuntime {
  readonly kind: 'warp'
  readonly id: string
  readonly parentIndex: number
  readonly cols: number
  readonly rows: number
  readonly boundsX: number
  readonly boundsY: number
  readonly invBoundsW: number
  readonly invBoundsH: number
  readonly keyformMode: 'delta' | 'absolute'
  readonly isBezier: boolean
  readonly isBicubic: boolean
  readonly pointCount: number
  readonly basePoints: Float32Array
  readonly localPoints: Float32Array
  readonly worldPoints: Float32Array
  readonly keyforms: KeyformTable | null
  readonly blendShapes: readonly KeyformTable[]
  mirrored: boolean
}

type DeformerNodeRuntime = RotationNodeRuntime | WarpNodeRuntime

function buildUniformGrid(spec: WarpDeformerSpec): Float32Array {
  const cols = spec.cols
  const rows = spec.rows
  const out = new Float32Array((cols + 1) * (rows + 1) * 2)
  let ptr = 0
  for (let r = 0; r <= rows; r++) {
    const py = spec.bounds.y + (r / rows) * spec.bounds.h
    for (let c = 0; c <= cols; c++) {
      out[ptr++] = spec.bounds.x + (c / cols) * spec.bounds.w
      out[ptr++] = py
    }
  }
  return out
}

function sampleGridCoord(
  pts: Float32Array,
  cols: number,
  rows: number,
  r: number,
  c: number,
  axis: 0 | 1,
): number {
  const rowStride = cols + 1
  if (r < 0) {
    return (
      2 * sampleGridCoord(pts, cols, rows, 0, c, axis) -
      sampleGridCoord(pts, cols, rows, 1, c, axis)
    )
  }
  if (r > rows) {
    return (
      2 * sampleGridCoord(pts, cols, rows, rows, c, axis) -
      sampleGridCoord(pts, cols, rows, rows - 1, c, axis)
    )
  }
  if (c < 0) {
    const i0 = r * rowStride * 2 + axis
    const i1 = i0 + 2
    return 2 * pts[i0]! - pts[i1]!
  }
  if (c > cols) {
    const iN = (r * rowStride + cols) * 2 + axis
    const iPrev = iN - 2
    return 2 * pts[iN]! - pts[iPrev]!
  }
  return pts[(r * rowStride + c) * 2 + axis]!
}

function evalBicubicWarp(
  node: WarpNodeRuntime,
  u: number,
  v: number,
  out: Float32Array,
  offset: number,
): void {
  const pts = node.worldPoints
  const cols = node.cols
  const rows = node.rows
  const cu = u < 0 ? 0 : u > 1 ? 1 : u
  const cv = v < 0 ? 0 : v > 1 ? 1 : v
  const du = u - cu
  const dv = v - cv

  const fu = cu * cols
  const fv = cv * rows
  const ci = fu >= cols ? cols - 1 : Math.floor(fu)
  const ri = fv >= rows ? rows - 1 : Math.floor(fv)
  const s = fu - ci
  const t = fv - ri
  const s2 = s * s
  const s3 = s2 * s
  const t2 = t * t
  const t3 = t2 * t

  const wu0 = -0.5 * s + s2 - 0.5 * s3
  const wu1 = 1 - 2.5 * s2 + 1.5 * s3
  const wu2 = 0.5 * s + 2 * s2 - 1.5 * s3
  const wu3 = -0.5 * s2 + 0.5 * s3

  const wv0 = -0.5 * t + t2 - 0.5 * t3
  const wv1 = 1 - 2.5 * t2 + 1.5 * t3
  const wv2 = 0.5 * t + 2 * t2 - 1.5 * t3
  const wv3 = -0.5 * t2 + 0.5 * t3

  let ox = 0
  let oy = 0
  for (let dr = -1; dr <= 2; dr++) {
    const wv = dr === -1 ? wv0 : dr === 0 ? wv1 : dr === 1 ? wv2 : wv3
    const rr = ri + dr
    const rx =
      wu0 * sampleGridCoord(pts, cols, rows, rr, ci - 1, 0) +
      wu1 * sampleGridCoord(pts, cols, rows, rr, ci, 0) +
      wu2 * sampleGridCoord(pts, cols, rows, rr, ci + 1, 0) +
      wu3 * sampleGridCoord(pts, cols, rows, rr, ci + 2, 0)
    const ry =
      wu0 * sampleGridCoord(pts, cols, rows, rr, ci - 1, 1) +
      wu1 * sampleGridCoord(pts, cols, rows, rr, ci, 1) +
      wu2 * sampleGridCoord(pts, cols, rows, rr, ci + 1, 1) +
      wu3 * sampleGridCoord(pts, cols, rows, rr, ci + 2, 1)
    ox += wv * rx
    oy += wv * ry
  }

  if (du !== 0) {
    const dwu0 = -0.5 + 2 * s - 1.5 * s2
    const dwu1 = -5 * s + 4.5 * s2
    const dwu2 = 0.5 + 4 * s - 4.5 * s2
    const dwu3 = -s + 1.5 * s2
    let tx = 0
    let ty = 0
    for (let dr = -1; dr <= 2; dr++) {
      const wv = dr === -1 ? wv0 : dr === 0 ? wv1 : dr === 1 ? wv2 : wv3
      const rr = ri + dr
      tx +=
        wv *
        (dwu0 * sampleGridCoord(pts, cols, rows, rr, ci - 1, 0) +
          dwu1 * sampleGridCoord(pts, cols, rows, rr, ci, 0) +
          dwu2 * sampleGridCoord(pts, cols, rows, rr, ci + 1, 0) +
          dwu3 * sampleGridCoord(pts, cols, rows, rr, ci + 2, 0))
      ty +=
        wv *
        (dwu0 * sampleGridCoord(pts, cols, rows, rr, ci - 1, 1) +
          dwu1 * sampleGridCoord(pts, cols, rows, rr, ci, 1) +
          dwu2 * sampleGridCoord(pts, cols, rows, rr, ci + 1, 1) +
          dwu3 * sampleGridCoord(pts, cols, rows, rr, ci + 2, 1))
    }
    ox += tx * cols * du
    oy += ty * cols * du
  }

  if (dv !== 0) {
    const dwv0 = -0.5 + 2 * t - 1.5 * t2
    const dwv1 = -5 * t + 4.5 * t2
    const dwv2 = 0.5 + 4 * t - 4.5 * t2
    const dwv3 = -t + 1.5 * t2
    let tx = 0
    let ty = 0
    for (let dr = -1; dr <= 2; dr++) {
      const dwv = dr === -1 ? dwv0 : dr === 0 ? dwv1 : dr === 1 ? dwv2 : dwv3
      const rr = ri + dr
      tx +=
        dwv *
        (wu0 * sampleGridCoord(pts, cols, rows, rr, ci - 1, 0) +
          wu1 * sampleGridCoord(pts, cols, rows, rr, ci, 0) +
          wu2 * sampleGridCoord(pts, cols, rows, rr, ci + 1, 0) +
          wu3 * sampleGridCoord(pts, cols, rows, rr, ci + 2, 0))
      ty +=
        dwv *
        (wu0 * sampleGridCoord(pts, cols, rows, rr, ci - 1, 1) +
          wu1 * sampleGridCoord(pts, cols, rows, rr, ci, 1) +
          wu2 * sampleGridCoord(pts, cols, rows, rr, ci + 1, 1) +
          wu3 * sampleGridCoord(pts, cols, rows, rr, ci + 2, 1))
    }
    ox += tx * rows * dv
    oy += ty * rows * dv
  }

  out[offset] = ox
  out[offset + 1] = oy
}

function evalWarpGridPoint(
  node: WarpNodeRuntime,
  x: number,
  y: number,
  out: Float32Array,
  offset: number,
): void {
  const u = (x - node.boundsX) * node.invBoundsW
  const v = (y - node.boundsY) * node.invBoundsH
  const pts = node.worldPoints

  if (node.isBicubic) {
    evalBicubicWarp(node, u, v, out, offset)
    return
  }

  if (node.isBezier) {
    const cu = u < 0 ? 0 : u > 1 ? 1 : u
    const cv = v < 0 ? 0 : v > 1 ? 1 : v
    const du = u - cu
    const dv = v - cv

    const su = 1 - cu
    const su2 = su * su
    const u2 = cu * cu
    const bu0 = su2 * su
    const bu1 = 3 * su2 * cu
    const bu2 = 3 * su * u2
    const bu3 = u2 * cu

    const sv = 1 - cv
    const sv2 = sv * sv
    const v2 = cv * cv
    const bv0 = sv2 * sv
    const bv1 = 3 * sv2 * cv
    const bv2 = 3 * sv * v2
    const bv3 = v2 * cv

    let ox = 0
    let oy = 0
    for (let r = 0; r < 4; r++) {
      const bv = r === 0 ? bv0 : r === 1 ? bv1 : r === 2 ? bv2 : bv3
      const rowOff = r * 8
      const rx =
        bu0 * pts[rowOff]! +
        bu1 * pts[rowOff + 2]! +
        bu2 * pts[rowOff + 4]! +
        bu3 * pts[rowOff + 6]!
      const ry =
        bu0 * pts[rowOff + 1]! +
        bu1 * pts[rowOff + 3]! +
        bu2 * pts[rowOff + 5]! +
        bu3 * pts[rowOff + 7]!
      ox += bv * rx
      oy += bv * ry
    }

    if (du !== 0) {
      const dbu0 = -3 * su2
      const dbu1 = 3 * su2 - 6 * su * cu
      const dbu2 = 6 * su * cu - 3 * u2
      const dbu3 = 3 * u2
      let tx = 0
      let ty = 0
      for (let r = 0; r < 4; r++) {
        const bv = r === 0 ? bv0 : r === 1 ? bv1 : r === 2 ? bv2 : bv3
        const rowOff = r * 8
        tx +=
          bv *
          (dbu0 * pts[rowOff]! +
            dbu1 * pts[rowOff + 2]! +
            dbu2 * pts[rowOff + 4]! +
            dbu3 * pts[rowOff + 6]!)
        ty +=
          bv *
          (dbu0 * pts[rowOff + 1]! +
            dbu1 * pts[rowOff + 3]! +
            dbu2 * pts[rowOff + 5]! +
            dbu3 * pts[rowOff + 7]!)
      }
      ox += tx * du
      oy += ty * du
    }

    if (dv !== 0) {
      const dbv0 = -3 * sv2
      const dbv1 = 3 * sv2 - 6 * sv * cv
      const dbv2 = 6 * sv * cv - 3 * v2
      const dbv3 = 3 * v2
      let tx = 0
      let ty = 0
      for (let r = 0; r < 4; r++) {
        const dbv = r === 0 ? dbv0 : r === 1 ? dbv1 : r === 2 ? dbv2 : dbv3
        const rowOff = r * 8
        tx +=
          dbv *
          (bu0 * pts[rowOff]! +
            bu1 * pts[rowOff + 2]! +
            bu2 * pts[rowOff + 4]! +
            bu3 * pts[rowOff + 6]!)
        ty +=
          dbv *
          (bu0 * pts[rowOff + 1]! +
            bu1 * pts[rowOff + 3]! +
            bu2 * pts[rowOff + 5]! +
            bu3 * pts[rowOff + 7]!)
      }
      ox += tx * dv
      oy += ty * dv
    }

    out[offset] = ox
    out[offset + 1] = oy
    return
  }

  const cols = node.cols
  const rows = node.rows
  const fu = u * cols
  const fv = v * rows
  let ci = Math.floor(fu)
  let ri = Math.floor(fv)
  if (ci < 0) ci = 0
  else if (ci >= cols) ci = cols - 1
  if (ri < 0) ri = 0
  else if (ri >= rows) ri = rows - 1

  const lu = fu - ci
  const lv = fv - ri
  const rowStride = cols + 1
  const i00 = (ri * rowStride + ci) * 2
  const i10 = i00 + 2
  const i01 = i00 + rowStride * 2
  const i11 = i01 + 2

  const a0 = 1 - lu
  const b0 = 1 - lv
  const w00 = a0 * b0
  const w10 = lu * b0
  const w01 = a0 * lv
  const w11 = lu * lv

  out[offset] = pts[i00]! * w00 + pts[i10]! * w10 + pts[i01]! * w01 + pts[i11]! * w11
  out[offset + 1] =
    pts[i00 + 1]! * w00 + pts[i10 + 1]! * w10 + pts[i01 + 1]! * w01 + pts[i11 + 1]! * w11
}

export class DeformerGraph {
  private readonly nodes: DeformerNodeRuntime[]
  private readonly indexById = new Map<string, number>()
  private readonly nodeDirty: Uint8Array
  private readonly rotScratch = new Float32Array(5)
  private readonly parentFrameMat = createMat2D()
  private readonly ptScratch = new Float32Array(10)
  private everEvaluated = false

  constructor(specs: readonly DeformerSpec[], params: ParameterStore) {
    const specById = new Map<string, DeformerSpec>()
    for (const s of specs) specById.set(s.id, s)

    const ordered: DeformerSpec[] = []
    const visited = new Set<string>()
    const visit = (s: DeformerSpec): void => {
      if (visited.has(s.id)) return
      visited.add(s.id)
      if (s.parentId !== undefined) {
        const parent = specById.get(s.parentId)
        if (parent) visit(parent)
      }
      ordered.push(s)
    }
    for (const s of specs) visit(s)

    this.nodes = []
    for (let i = 0; i < ordered.length; i++) {
      this.indexById.set(ordered[i]!.id, i)
    }

    for (let i = 0; i < ordered.length; i++) {
      const spec = ordered[i]!
      const parentIndex =
        spec.parentId !== undefined ? (this.indexById.get(spec.parentId) ?? -1) : -1

      if (spec.kind === 'rotation') {
        this.nodes.push(this.buildRotation(spec, parentIndex, params))
      } else {
        this.nodes.push(this.buildWarp(spec, parentIndex, params))
      }
    }
    this.nodeDirty = new Uint8Array(this.nodes.length).fill(1)
  }

  private buildRotation(
    spec: RotationDeformerSpec,
    parentIndex: number,
    params: ParameterStore,
  ): RotationNodeRuntime {
    const hasKeyforms = Boolean(spec.axes && spec.axes.length > 0 && spec.keyforms?.length)
    const blendShapes = (spec.blendShapes ?? [])
      .filter(bs => bs.axes.length > 0 && bs.keyforms.length > 0)
      .map(bs => KeyformTable.fromVectors(bs.axes, bs.keyforms, 5, params))
    return {
      kind: 'rotation',
      id: spec.id,
      parentIndex,
      originX: spec.origin[0],
      originY: spec.origin[1],
      baseAngle: spec.baseAngle ?? 0,
      baseScaleX: spec.baseScale?.[0] ?? 1,
      baseScaleY: spec.baseScale?.[1] ?? 1,
      reflectX: spec.reflectX ? -1 : 1,
      reflectY: spec.reflectY ? -1 : 1,
      keyforms: hasKeyforms
        ? KeyformTable.fromVectors(spec.axes!, spec.keyforms!, 5, params)
        : null,
      blendShapes,
      localMat: createMat2D(),
      worldMat: createMat2D(),
      mirrored: false,
    }
  }

  private buildWarp(
    spec: WarpDeformerSpec,
    parentIndex: number,
    params: ParameterStore,
  ): WarpNodeRuntime {
    const pointCount = (spec.cols + 1) * (spec.rows + 1)
    const stride = pointCount * 2
    const basePoints = spec.basePoints ? new Float32Array(spec.basePoints) : buildUniformGrid(spec)
    const hasKeyforms = Boolean(spec.axes && spec.axes.length > 0 && spec.keyforms?.length)
    const blendShapes = (spec.blendShapes ?? [])
      .filter(bs => bs.axes.length > 0 && bs.keyforms.length > 0)
      .map(bs => KeyformTable.fromVectors(bs.axes, bs.keyforms, stride, params))

    return {
      kind: 'warp',
      id: spec.id,
      parentIndex,
      cols: spec.cols,
      rows: spec.rows,
      boundsX: spec.bounds.x,
      boundsY: spec.bounds.y,
      invBoundsW: 1 / Math.max(1e-6, spec.bounds.w),
      invBoundsH: 1 / Math.max(1e-6, spec.bounds.h),
      keyformMode: spec.keyformMode ?? 'delta',
      isBezier: spec.interpolation === 'bezier' && spec.cols === 3 && spec.rows === 3,
      isBicubic:
        spec.interpolation === 'bicubic' ||
        (spec.interpolation === 'bezier' && (spec.cols !== 3 || spec.rows !== 3)),
      pointCount,
      basePoints,
      localPoints: new Float32Array(basePoints),
      worldPoints: new Float32Array(basePoints),
      keyforms: hasKeyforms
        ? KeyformTable.fromVectors(spec.axes!, spec.keyforms!, stride, params)
        : null,
      blendShapes,
      mirrored: false,
    }
  }

  isMirrored(nodeIndex: number): boolean {
    return this.nodes[nodeIndex]?.mirrored ?? false
  }

  isNodeDirty(nodeIndex: number): boolean {
    return nodeIndex >= 0 && this.nodeDirty[nodeIndex] === 1
  }

  clearDirty(): void {
    this.nodeDirty.fill(0)
  }

  indexOf(id: string): number {
    return this.indexById.get(id) ?? -1
  }

  get count(): number {
    return this.nodes.length
  }

  evaluate(params: ParameterStore, forceAll = false): void {
    const nodes = this.nodes
    const dirtyFlags = params.dirtyFlags
    const mustEval = forceAll || !this.everEvaluated
    this.everEvaluated = true

    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i]!
      let dirty =
        mustEval ||
        (node.parentIndex >= 0 && this.nodeDirty[node.parentIndex] === 1) ||
        (node.keyforms !== null && node.keyforms.hasDirtyParam(dirtyFlags))
      if (!dirty && node.blendShapes.length > 0) {
        for (let b = 0; b < node.blendShapes.length; b++) {
          if (node.blendShapes[b]!.hasDirtyParam(dirtyFlags)) {
            dirty = true
            break
          }
        }
      }
      if (!dirty) {
        this.nodeDirty[i] = 0
        continue
      }
      this.nodeDirty[i] = 1

      if (node.kind === 'rotation') {
        if (node.keyforms) {
          node.keyforms.evalInto(params, this.rotScratch, false)
        } else {
          this.rotScratch[0] = 0
          this.rotScratch[1] = 0
          this.rotScratch[2] = 0
          this.rotScratch[3] = 1
          this.rotScratch[4] = 1
        }
        for (let b = 0; b < node.blendShapes.length; b++) {
          node.blendShapes[b]!.evalInto(params, this.rotScratch, true)
        }
        const tx = this.rotScratch[0]!
        const ty = this.rotScratch[1]!
        const angleDeg = this.rotScratch[2]!
        const sx = this.rotScratch[3]!
        const sy = this.rotScratch[4]!

        fromTransform2D(
          node.localMat,
          tx,
          ty,
          (node.baseAngle + angleDeg) * DEG_TO_RAD,
          node.baseScaleX * sx * node.reflectX,
          node.baseScaleY * sy * node.reflectY,
          node.originX,
          node.originY,
        )

        if (node.parentIndex < 0) {
          node.worldMat.set(node.localMat)
        } else {
          const parent = nodes[node.parentIndex]!
          if (parent.kind === 'rotation') {
            multiplyMat2D(node.worldMat, parent.worldMat, node.localMat)
          } else {
            const ox = node.originX
            const oy = node.originY
            const eps = 0.5
            const inv2Eps = 1 / (2 * eps)
            evalWarpGridPoint(parent, ox, oy, this.ptScratch, 0)
            evalWarpGridPoint(parent, ox - eps, oy, this.ptScratch, 2)
            evalWarpGridPoint(parent, ox + eps, oy, this.ptScratch, 4)
            evalWarpGridPoint(parent, ox, oy - eps, this.ptScratch, 6)
            evalWarpGridPoint(parent, ox, oy + eps, this.ptScratch, 8)
            const wx = this.ptScratch[0]!
            const wy = this.ptScratch[1]!
            const a = (this.ptScratch[4]! - this.ptScratch[2]!) * inv2Eps
            const b = (this.ptScratch[5]! - this.ptScratch[3]!) * inv2Eps
            const c = (this.ptScratch[8]! - this.ptScratch[6]!) * inv2Eps
            const d = (this.ptScratch[9]! - this.ptScratch[7]!) * inv2Eps
            const pm = this.parentFrameMat
            pm[0] = a
            pm[1] = b
            pm[2] = c
            pm[3] = d
            pm[4] = wx - (a * ox + c * oy)
            pm[5] = wy - (b * ox + d * oy)
            multiplyMat2D(node.worldMat, pm, node.localMat)
          }
        }
        const wm = node.worldMat
        node.mirrored = wm[0]! * wm[3]! - wm[1]! * wm[2]! < 0
      } else {
        if (node.keyforms) {
          if (node.keyformMode === 'delta') {
            node.localPoints.set(node.basePoints)
            node.keyforms.evalInto(params, node.localPoints, true)
          } else {
            node.keyforms.evalInto(params, node.localPoints, false)
          }
        } else {
          node.localPoints.set(node.basePoints)
        }
        for (let b = 0; b < node.blendShapes.length; b++) {
          node.blendShapes[b]!.evalInto(params, node.localPoints, true)
        }

        if (node.parentIndex < 0) {
          node.worldPoints.set(node.localPoints)
          node.mirrored = false
        } else {
          const parent = nodes[node.parentIndex]!
          this.transformArray(parent, node.localPoints, node.worldPoints, node.pointCount)
          node.mirrored = parent.mirrored
        }
      }
    }
  }

  evalPoint(nodeIndex: number, x: number, y: number, out: Float32Array, offset = 0): void {
    const node = this.nodes[nodeIndex]
    if (!node) {
      out[offset] = x
      out[offset + 1] = y
      return
    }
    if (node.kind === 'rotation') {
      const m = node.worldMat
      out[offset] = m[0]! * x + m[2]! * y + m[4]!
      out[offset + 1] = m[1]! * x + m[3]! * y + m[5]!
    } else {
      evalWarpGridPoint(node, x, y, out, offset)
    }
  }

  transformMesh(
    nodeIndex: number,
    src: Float32Array,
    dst: Float32Array,
    vertexCount: number,
  ): void {
    const node = this.nodes[nodeIndex]
    if (!node) {
      if (src !== dst) dst.set(src.subarray(0, vertexCount * 2))
      return
    }
    this.transformArray(node, src, dst, vertexCount)
  }

  private transformArray(
    node: DeformerNodeRuntime,
    src: Float32Array,
    dst: Float32Array,
    pointCount: number,
  ): void {
    const len = pointCount * 2
    if (node.kind === 'rotation') {
      const m = node.worldMat
      const a = m[0]!
      const b = m[1]!
      const c = m[2]!
      const d = m[3]!
      const tx = m[4]!
      const ty = m[5]!
      for (let i = 0; i < len; i += 2) {
        const x = src[i]!
        const y = src[i + 1]!
        dst[i] = a * x + c * y + tx
        dst[i + 1] = b * x + d * y + ty
      }
    } else {
      for (let i = 0; i < len; i += 2) {
        evalWarpGridPoint(node, src[i]!, src[i + 1]!, dst, i)
      }
    }
  }
}
