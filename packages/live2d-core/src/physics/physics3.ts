import { clamp, expDecay } from '../math/filters.js'
import type { Live2DModel } from '../model/live2dModel.js'
import { createPhysicsConfig } from '../schema/defaults.js'
import type {
  Physics3AxisType,
  Physics3ColliderSpec,
  Physics3Json,
  Physics3NormalizationRange,
  PhysicsConfig,
  PhysicsExternalForce,
} from '../schema/types.js'

const AIR_RESISTANCE = 5.0
const MAX_WEIGHT = 100.0
const MOVEMENT_THRESHOLD = 0.001
const DEG_TO_RAD = Math.PI / 180

interface CompiledInput {
  readonly paramIndex: number
  readonly weight: number
  readonly type: Physics3AxisType
  readonly reflect: boolean
}

interface CompiledOutput {
  readonly paramIndex: number
  readonly vertexIndex: number
  readonly scale: number
  readonly weight: number
  readonly type: Physics3AxisType
  readonly reflect: boolean
}

interface ParticleState {
  readonly mobility: number
  readonly delay: number
  readonly acceleration: number
  readonly radius: number
  initX: number
  initY: number
  posX: number
  posY: number
  lastPosX: number
  lastPosY: number
  velX: number
  velY: number
  lastGravX: number
  lastGravY: number
}

interface SubRigRuntime {
  readonly id: string
  readonly normPos: Physics3NormalizationRange
  readonly normAngle: Physics3NormalizationRange
  readonly inputs: readonly CompiledInput[]
  readonly outputs: readonly CompiledOutput[]
  readonly particles: readonly ParticleState[]
  readonly prevOutputs: Float32Array
  readonly curOutputs: Float32Array
  dragActive: boolean
  dragTargetX: number
  dragTargetY: number
  dragX: number
  dragY: number
  pendingImpX: number
  pendingImpY: number
}

function directionToRadian(fx: number, fy: number, tx: number, ty: number): number {
  const q1 = Math.atan2(ty, tx)
  const q2 = Math.atan2(fy, fx)
  let ret = q1 - q2
  while (ret < -Math.PI) ret += Math.PI * 2
  while (ret > Math.PI) ret -= Math.PI * 2
  return ret
}

function normalizeParam(
  value: number,
  pMin: number,
  pMax: number,
  norm: Physics3NormalizationRange,
  reflect: boolean,
): number {
  const lo = Math.min(pMin, pMax)
  const hi = Math.max(pMin, pMax)
  const clamped = clamp(value, lo, hi)
  const mid = lo + (hi - lo) * 0.5
  const delta = clamped - mid

  const nLo = Math.min(norm.Minimum, norm.Maximum)
  const nHi = Math.max(norm.Minimum, norm.Maximum)
  const nMid = norm.Default

  let res = nMid
  if (delta > 0) {
    const span = hi - mid
    if (span > 1e-8) res = nMid + delta * ((nHi - nMid) / span)
  } else if (delta < 0) {
    const span = lo - mid
    if (Math.abs(span) > 1e-8) res = nMid + delta * ((nLo - nMid) / span)
  }

  return reflect ? res : -res
}

export class Physics3Engine {
  private config: PhysicsConfig
  private subRigs: SubRigRuntime[] = []
  private readonly subRigById = new Map<string, SubRigRuntime>()
  private colliders: Physics3ColliderSpec[] = []
  private readonly colScratch = new Float32Array(5)
  private paramCache: Float32Array = new Float32Array(0)
  private fps = 60
  private remainTime = 0

  constructor(config?: Partial<PhysicsConfig>) {
    this.config = createPhysicsConfig(config)
  }

  configure(spec: Physics3Json | undefined, model: Live2DModel): void {
    this.subRigs = []
    this.subRigById.clear()
    this.colliders = spec?.Colliders ? [...spec.Colliders] : []
    this.remainTime = 0

    if (!spec || !spec.PhysicsSettings?.length) return

    this.fps =
      spec.Meta?.Fps && Number.isFinite(spec.Meta.Fps) && spec.Meta.Fps > 0 ? spec.Meta.Fps : 60

    const eff = spec.Meta?.EffectiveForces
    if (eff?.Gravity) {
      this.config.gravityX = eff.Gravity.X
      this.config.gravityY = eff.Gravity.Y
    }
    if (eff?.Wind) {
      this.config.windX = eff.Wind.X
      this.config.windY = eff.Wind.Y
    }

    for (const raw of spec.PhysicsSettings) {
      const inputs: CompiledInput[] = []
      for (const inp of raw.Input) {
        const idx = model.params.indexOf(inp.Source.Id)
        if (idx < 0) continue
        inputs.push({
          paramIndex: idx,
          weight: inp.Weight,
          type: inp.Type,
          reflect: Boolean(inp.Reflect),
        })
      }

      const outputs: CompiledOutput[] = []
      for (const out of raw.Output) {
        const idx = model.params.indexOf(out.Destination.Id)
        if (idx < 0) continue
        outputs.push({
          paramIndex: idx,
          vertexIndex: out.VertexIndex,
          scale: out.Scale,
          weight: out.Weight,
          type: out.Type,
          reflect: Boolean(out.Reflect),
        })
      }

      const particles: ParticleState[] = []
      let accX = 0
      let accY = 0
      for (let i = 0; i < raw.Vertices.length; i++) {
        const v = raw.Vertices[i]!
        if (i === 0) {
          accX = v.Position?.X ?? 0
          accY = v.Position?.Y ?? 0
        } else {
          accY += v.Radius
        }
        particles.push({
          mobility: v.Mobility,
          delay: v.Delay,
          acceleration: v.Acceleration,
          radius: v.Radius,
          initX: accX,
          initY: accY,
          posX: accX,
          posY: accY,
          lastPosX: accX,
          lastPosY: accY,
          velX: 0,
          velY: 0,
          lastGravX: 0,
          lastGravY: 1,
        })
      }

      if (particles.length < 2) continue

      const runtime: SubRigRuntime = {
        id: raw.Id,
        normPos: raw.Normalization.Position,
        normAngle: raw.Normalization.Angle,
        inputs,
        outputs,
        particles,
        prevOutputs: new Float32Array(outputs.length),
        curOutputs: new Float32Array(outputs.length),
        dragActive: false,
        dragTargetX: 0,
        dragTargetY: 0,
        dragX: 0,
        dragY: 0,
        pendingImpX: 0,
        pendingImpY: 0,
      }
      this.subRigs.push(runtime)
      this.subRigById.set(raw.Id, runtime)
    }

    this.stabilize(model)
  }

  setConfig(patch: Partial<PhysicsConfig>): void {
    this.config = { ...this.config, ...patch }
  }

  getConfig(): Readonly<PhysicsConfig> {
    return this.config
  }

  setColliders(colliders: readonly Physics3ColliderSpec[]): void {
    this.colliders = [...colliders]
  }

  getColliders(): readonly Physics3ColliderSpec[] {
    return this.colliders
  }

  private resolveColliders(
    rigId: string,
    prevX: number,
    prevY: number,
    nx: number,
    ny: number,
    segRadius: number,
  ): void {
    let x = nx
    let y = ny
    let hit = 0
    let hitNx = 0
    let hitNy = 0

    for (let iter = 0; iter < 3; iter++) {
      let pushed = false
      for (let c = 0; c < this.colliders.length; c++) {
        const col = this.colliders[c]!
        if (col.rigIds && col.rigIds.length > 0 && !col.rigIds.includes(rigId)) continue
        const r = Math.max(1e-4, col.radius)
        let cx = col.x
        let cy = col.y
        if (col.kind === 'capsule' && col.x2 !== undefined && col.y2 !== undefined) {
          const sx = col.x2 - col.x
          const sy = col.y2 - col.y
          const segLenSq = sx * sx + sy * sy
          const t =
            segLenSq > 1e-8 ? clamp(((x - col.x) * sx + (y - col.y) * sy) / segLenSq, 0, 1) : 0
          cx = col.x + sx * t
          cy = col.y + sy * t
        }
        const px = x - cx
        const py = y - cy
        const distSq = px * px + py * py
        if (distSq < r * r) {
          let ux: number
          let uy: number
          if (distSq > 1e-10) {
            const dist = Math.sqrt(distSq)
            ux = px / dist
            uy = py / dist
          } else {
            const fx = x - prevX
            const fy = y - prevY
            const fLen = Math.hypot(fx, fy)
            if (fLen > 1e-6) {
              ux = fx / fLen
              uy = fy / fLen
            } else {
              ux = 1
              uy = 0
            }
          }
          x = cx + ux * r
          y = cy + uy * r
          hit = 1
          hitNx = ux
          hitNy = uy
          pushed = true
        }
      }
      if (!pushed) break
      if (iter < 2) {
        const dx = x - prevX
        const dy = y - prevY
        const len = Math.hypot(dx, dy) || 1
        x = prevX + (dx / len) * segRadius
        y = prevY + (dy / len) * segRadius
      }
    }

    this.colScratch[0] = x
    this.colScratch[1] = y
    this.colScratch[2] = hit
    this.colScratch[3] = hitNx
    this.colScratch[4] = hitNy
  }

  injectImpulse(rigId: string, dx: number, dy = 0): void {
    const rig = this.subRigById.get(rigId)
    if (!rig) return
    if (Number.isFinite(dx)) rig.pendingImpX += dx
    if (Number.isFinite(dy)) rig.pendingImpY += dy
  }

  setDragTarget(rigId: string, dx: number, dy = 0): void {
    const rig = this.subRigById.get(rigId)
    if (!rig) return
    rig.dragActive = true
    rig.dragTargetX = Number.isFinite(dx) ? dx : 0
    rig.dragTargetY = Number.isFinite(dy) ? dy : 0
  }

  clearDragTarget(rigId: string): void {
    const rig = this.subRigById.get(rigId)
    if (!rig) return
    rig.dragActive = false
    rig.dragTargetX = 0
    rig.dragTargetY = 0
  }

  isActive(): boolean {
    for (const rig of this.subRigs) {
      if (rig.dragActive) return true
      if (Math.abs(rig.dragX) > 0.01 || Math.abs(rig.dragY) > 0.01) return true
      for (let i = 1; i < rig.particles.length; i++) {
        const p = rig.particles[i]!
        if (p.velX * p.velX + p.velY * p.velY > 1e-4) return true
      }
    }
    return false
  }

  reset(): void {
    this.remainTime = 0
    for (const rig of this.subRigs) {
      rig.dragActive = false
      rig.dragTargetX = 0
      rig.dragTargetY = 0
      rig.dragX = 0
      rig.dragY = 0
      rig.pendingImpX = 0
      rig.pendingImpY = 0
      rig.prevOutputs.fill(0)
      rig.curOutputs.fill(0)
      for (const p of rig.particles) {
        p.posX = p.initX
        p.posY = p.initY
        p.lastPosX = p.initX
        p.lastPosY = p.initY
        p.velX = 0
        p.velY = 0
        p.lastGravX = 0
        p.lastGravY = 1
      }
    }
  }

  stabilize(model: Live2DModel): void {
    this.remainTime = 0
    if (this.paramCache.length < model.params.count) {
      this.paramCache = new Float32Array(model.params.count)
    }
    this.paramCache.set(model.params.values)

    const baseLen = Math.hypot(this.config.gravityX, this.config.gravityY) || 1
    const baseGx = -this.config.gravityX / baseLen
    const baseGy = -this.config.gravityY / baseLen
    const wx = this.config.windX
    const wy = this.config.windY

    for (const rig of this.subRigs) {
      rig.pendingImpX = 0
      rig.pendingImpY = 0
      rig.dragX = 0
      rig.dragY = 0
      const { tx, ty, angle } = this.sampleInputs(rig, model, this.paramCache)
      const rad = angle * DEG_TO_RAD
      const cosR = Math.cos(rad)
      const sinR = Math.sin(rad)
      const rtx = tx * cosR + ty * sinR
      const rty = -tx * sinR + ty * cosR
      const cgx = baseGx * cosR + baseGy * sinR
      const cgy = -baseGx * sinR + baseGy * cosR
      const threshold = MOVEMENT_THRESHOLD * Math.max(1, Math.abs(rig.normPos.Maximum))

      const ps = rig.particles
      ps[0]!.posX = rtx
      ps[0]!.posY = rty
      ps[0]!.lastPosX = rtx
      ps[0]!.lastPosY = rty

      for (let i = 1; i < ps.length; i++) {
        const prev = ps[i - 1]!
        const cur = ps[i]!
        const fx = cgx * cur.acceleration + wx
        const fy = cgy * cur.acceleration + wy
        const fLen = Math.hypot(fx, fy) || 1
        let nx = prev.posX + (fx / fLen) * cur.radius
        let ny = prev.posY + (fy / fLen) * cur.radius
        if (this.colliders.length > 0) {
          this.resolveColliders(rig.id, prev.posX, prev.posY, nx, ny, cur.radius)
          nx = this.colScratch[0]!
          ny = this.colScratch[1]!
        }
        if (Math.abs(nx) < threshold) nx = 0
        cur.posX = nx
        cur.posY = ny
        cur.lastPosX = nx
        cur.lastPosY = ny
        cur.velX = 0
        cur.velY = 0
        cur.lastGravX = cgx
        cur.lastGravY = cgy
      }

      this.computeOutputs(rig, baseGx, baseGy)
      rig.prevOutputs.set(rig.curOutputs)
      for (let i = 0; i < rig.outputs.length; i++) {
        const out = rig.outputs[i]!
        const scaled = rig.curOutputs[i]! * out.scale
        const w = clamp(out.weight / MAX_WEIGHT, 0, 1)
        model.params.set(out.paramIndex, scaled, w)
        this.paramCache[out.paramIndex] = model.params.get(out.paramIndex)
      }
    }
  }

  update(model: Live2DModel, dtRaw: number, externalForce?: PhysicsExternalForce): void {
    if (!this.config.enabled || this.subRigs.length === 0) return

    const dt = clamp(dtRaw, 0, 0.1)
    if (dt <= 0) return

    if (this.paramCache.length < model.params.count) {
      this.paramCache = new Float32Array(model.params.count)
    }

    const stepSec = 1 / this.fps
    this.remainTime = Math.min(this.remainTime + dt, stepSec * 4)

    const gxRaw = externalForce?.gravityX ?? this.config.gravityX
    const gyRaw = externalForce?.gravityY ?? this.config.gravityY
    const gNorm = Math.hypot(gxRaw, gyRaw) || 1
    const baseGx = -gxRaw / gNorm
    const baseGy = -gyRaw / gNorm
    const wx = externalForce?.windX ?? this.config.windX
    const wy = externalForce?.windY ?? this.config.windY
    const extImpX = externalForce?.impulseX ?? 0
    const extImpY = externalForce?.impulseY ?? 0

    while (this.remainTime >= stepSec) {
      this.remainTime -= stepSec
      this.paramCache.set(model.params.values)
      for (const rig of this.subRigs) {
        rig.prevOutputs.set(rig.curOutputs)
        this.stepSubRig(
          rig,
          model,
          this.paramCache,
          stepSec,
          baseGx,
          baseGy,
          wx,
          wy,
          extImpX,
          extImpY,
        )

        for (let i = 0; i < rig.outputs.length; i++) {
          const out = rig.outputs[i]!
          const scaled = rig.curOutputs[i]! * out.scale
          const w = clamp(out.weight / MAX_WEIGHT, 0, 1)
          const pMin = model.params.mins[out.paramIndex] ?? -1
          const pMax = model.params.maxs[out.paramIndex] ?? 1
          const clamped = clamp(scaled, pMin, pMax)
          const curVal = this.paramCache[out.paramIndex] ?? 0
          this.paramCache[out.paramIndex] = w >= 1 ? clamped : curVal * (1 - w) + clamped * w
        }
      }
    }

    const alpha = clamp(this.remainTime / stepSec, 0, 1)
    for (const rig of this.subRigs) {
      for (let i = 0; i < rig.outputs.length; i++) {
        const out = rig.outputs[i]!
        const val = rig.prevOutputs[i]! * (1 - alpha) + rig.curOutputs[i]! * alpha
        const scaled = val * out.scale
        const w = clamp(out.weight / MAX_WEIGHT, 0, 1)
        model.params.set(out.paramIndex, scaled, w)
      }
    }
  }

  private sampleInputs(
    rig: SubRigRuntime,
    model: Live2DModel,
    paramValues: Float32Array,
  ): { tx: number; ty: number; angle: number } {
    let tx = 0
    let ty = 0
    let angle = 0
    const params = model.params
    for (let i = 0; i < rig.inputs.length; i++) {
      const inp = rig.inputs[i]!
      const w = inp.weight / MAX_WEIGHT
      const pVal = paramValues[inp.paramIndex] ?? 0
      const pMin = params.mins[inp.paramIndex] ?? -1
      const pMax = params.maxs[inp.paramIndex] ?? 1

      if (inp.type === 'X') {
        tx += normalizeParam(pVal, pMin, pMax, rig.normPos, inp.reflect) * w
      } else if (inp.type === 'Y') {
        ty += normalizeParam(pVal, pMin, pMax, rig.normPos, inp.reflect) * w
      } else {
        angle += normalizeParam(pVal, pMin, pMax, rig.normAngle, inp.reflect) * w
      }
    }
    return { tx, ty, angle }
  }

  private stepSubRig(
    rig: SubRigRuntime,
    model: Live2DModel,
    paramValues: Float32Array,
    dt: number,
    baseGx: number,
    baseGy: number,
    wx: number,
    wy: number,
    extImpX: number,
    extImpY: number,
  ): void {
    rig.dragX = expDecay(
      rig.dragX,
      rig.dragActive ? rig.dragTargetX : 0,
      rig.dragActive ? 22 : 9,
      dt,
    )
    rig.dragY = expDecay(
      rig.dragY,
      rig.dragActive ? rig.dragTargetY : 0,
      rig.dragActive ? 22 : 9,
      dt,
    )

    const { tx, ty, angle } = this.sampleInputs(rig, model, paramValues)
    const rad = angle * DEG_TO_RAD
    const cosR = Math.cos(rad)
    const sinR = Math.sin(rad)

    const rootX = tx * cosR + ty * sinR + rig.dragX
    const rootY = -tx * sinR + ty * cosR + rig.dragY
    const cgx = baseGx * cosR + baseGy * sinR
    const cgy = -baseGx * sinR + baseGy * cosR
    const threshold = MOVEMENT_THRESHOLD * Math.max(1, Math.abs(rig.normPos.Maximum))

    const ps = rig.particles
    ps[0]!.lastPosX = ps[0]!.posX
    ps[0]!.lastPosY = ps[0]!.posY
    ps[0]!.posX = rootX
    ps[0]!.posY = rootY

    const impX = rig.pendingImpX + extImpX
    const impY = rig.pendingImpY + extImpY
    rig.pendingImpX = 0
    rig.pendingImpY = 0

    for (let i = 1; i < ps.length; i++) {
      const prev = ps[i - 1]!
      const cur = ps[i]!
      cur.lastPosX = cur.posX
      cur.lastPosY = cur.posY

      const fx = cgx * cur.acceleration + wx + impX
      const fy = cgy * cur.acceleration + wy + impY
      const delay = cur.delay * dt * 30.0

      const dx0 = cur.posX - prev.posX
      const dy0 = cur.posY - prev.posY
      const rot = directionToRadian(cur.lastGravX, cur.lastGravY, cgx, cgy) / AIR_RESISTANCE
      const c = Math.cos(rot)
      const s = Math.sin(rot)
      const rx = c * dx0 - s * dy0
      const ry = s * dx0 + c * dy0

      let nx = prev.posX + rx + cur.velX * delay + fx * delay * delay
      let ny = prev.posY + ry + cur.velY * delay + fy * delay * delay

      const ndx = nx - prev.posX
      const ndy = ny - prev.posY
      const nLen = Math.hypot(ndx, ndy) || 1
      nx = prev.posX + (ndx / nLen) * cur.radius
      ny = prev.posY + (ndy / nLen) * cur.radius

      let colHit = false
      let colNx = 0
      let colNy = 0
      if (this.colliders.length > 0) {
        this.resolveColliders(rig.id, prev.posX, prev.posY, nx, ny, cur.radius)
        nx = this.colScratch[0]!
        ny = this.colScratch[1]!
        colHit = this.colScratch[2]! > 0.5
        colNx = this.colScratch[3]!
        colNy = this.colScratch[4]!
      }

      if (Math.abs(nx) < threshold && !colHit) nx = 0
      cur.posX = nx
      cur.posY = ny

      if (delay > 1e-6) {
        let vx = ((cur.posX - cur.lastPosX) / delay) * cur.mobility
        let vy = ((cur.posY - cur.lastPosY) / delay) * cur.mobility
        if (colHit) {
          const vn = vx * colNx + vy * colNy
          if (vn < 0) {
            vx -= vn * colNx
            vy -= vn * colNy
          }
        }
        cur.velX = vx
        cur.velY = vy
      }
      cur.lastGravX = cgx
      cur.lastGravY = cgy
    }

    this.computeOutputs(rig, baseGx, baseGy)
  }

  private computeOutputs(rig: SubRigRuntime, baseGx: number, baseGy: number): void {
    const ps = rig.particles
    for (let i = 0; i < rig.outputs.length; i++) {
      const out = rig.outputs[i]!
      const vIdx = out.vertexIndex
      if (vIdx < 1 || vIdx >= ps.length) {
        rig.curOutputs[i] = 0
        continue
      }
      const prev = ps[vIdx - 1]!
      const cur = ps[vIdx]!
      const tx = cur.posX - prev.posX
      const ty = cur.posY - prev.posY

      let val: number
      if (out.type === 'X') {
        val = tx
      } else if (out.type === 'Y') {
        val = ty
      } else {
        let parentGx: number
        let parentGy: number
        if (vIdx >= 2) {
          const pp = ps[vIdx - 2]!
          parentGx = prev.posX - pp.posX
          parentGy = prev.posY - pp.posY
        } else {
          parentGx = baseGx
          parentGy = baseGy
        }
        val = directionToRadian(parentGx, parentGy, tx, ty)
      }

      if (out.reflect) val = -val
      rig.curOutputs[i] = val
    }
  }
}
