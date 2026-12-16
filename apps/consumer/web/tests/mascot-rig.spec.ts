import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { PNG } from 'pngjs'
import { describe, expect, it } from 'vitest'
import {
  Live2DModel,
  parseMotion3,
  resolveModelSpec,
  sampleSegments,
  type CubismMotion3Json,
  type Live2DModelManifest,
  type Live2DModelSpec,
  type MotionClip,
} from '@hikarinagi/live2d-core'

const WEB_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PUBLIC_DIR = process.env.MASCOT_SCAN_ROOT ?? path.join(WEB_ROOT, 'public')
const OUT_DIR = process.env.MASCOT_SCAN_OUT
const FULL_SAMPLES = Number(process.env.MASCOT_SCAN_FULL ?? 0)
const SWEEP_STEPS = 4
const REAL_SAMPLES = 48
const SCALE = 0.5
const ALPHA_CUT = 0.5
const SEAM_MIN_PX = 4
const LINE_MIN_PX = 6
const W = Math.round(864 * SCALE)
const H = Math.round(1152 * SCALE)

interface Atlas {
  width: number
  height: number
  data: Uint8Array
  line: Uint8Array
}

interface Variant {
  name: string
  spec: Live2DModelSpec
  atlases: Atlas[]
  clips: MotionClip[]
}

interface Sample {
  label: string
  pose: string
  params: Map<string, number>
  parts: Map<string, number>
}

interface Frame {
  owner: Int16Array
  second: Int16Array
  line: Uint8Array
  restX: Float32Array
  restY: Float32Array
  rgb: Float32Array
  cells: (Int32Array | null)[]
}

interface Joint {
  a: number
  b: number
  band: Set<number>
  base: number
}

interface Rest {
  frame: Frame
  pos: Float32Array[]
  joints: Joint[]
}

interface Finding {
  variant: string
  sample: string
  kind: 'seam' | 'stroke' | 'geometry'
  meshes: string[]
  pixels: number
}

interface ManifestEntry {
  id: string
  modelUrl: string
  outfits?: { id: string; modelUrl: string }[]
}

function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function readJson<T>(file: string): T {
  return JSON.parse(fs.readFileSync(file, 'utf8')) as T
}

function lineMask(width: number, height: number, data: Uint8Array): Uint8Array {
  const r = 3
  const lum = new Float32Array(width * height)
  for (let i = 0; i < lum.length; i++) {
    lum[i] =
      data[i * 4 + 3]! > 200
        ? 0.299 * data[i * 4]! + 0.587 * data[i * 4 + 1]! + 0.114 * data[i * 4 + 2]!
        : 0
  }
  const rowMax = new Float32Array(lum.length)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let m = 0
      for (let k = Math.max(0, x - r); k <= Math.min(width - 1, x + r); k++)
        m = Math.max(m, lum[y * width + k]!)
      rowMax[y * width + x] = m
    }
  }
  const out = new Uint8Array(lum.length)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x
      if (data[i * 4 + 3]! <= 200) continue
      let m = 0
      for (let k = Math.max(0, y - r); k <= Math.min(height - 1, y + r); k++)
        m = Math.max(m, rowMax[k * width + x]!)
      if (m - lum[i]! > 45) out[i] = 1
    }
  }
  return out
}

async function loadVariants(): Promise<Variant[]> {
  const manifest = readJson<{ entries: ManifestEntry[] }>(
    path.join(PUBLIC_DIR, 'mascot/manifest.json'),
  )
  const urls = new Map<string, string>()
  for (const entry of manifest.entries) {
    urls.set(`${entry.id}:default`, entry.modelUrl)
    for (const outfit of entry.outfits ?? []) urls.set(`${entry.id}:${outfit.id}`, outfit.modelUrl)
  }
  const atlasCache = new Map<string, Atlas>()
  const variants: Variant[] = []
  for (const [name, url] of urls) {
    const file = path.join(PUBLIC_DIR, url)
    const dir = path.dirname(file)
    const raw = readJson<Live2DModelSpec | Live2DModelManifest>(file)
    const spec = await resolveModelSpec(raw, async rel => readJson(path.join(dir, rel)))
    const atlases = spec.textures.map(tex => {
      const src = path.join(dir, tex.src)
      let atlas = atlasCache.get(src)
      if (!atlas) {
        const png = PNG.sync.read(fs.readFileSync(src))
        const data = new Uint8Array(png.data)
        atlas = {
          width: png.width,
          height: png.height,
          data,
          line: lineMask(png.width, png.height, data),
        }
        atlasCache.set(src, atlas)
      }
      return atlas
    })
    const clips = (spec.motions ?? []).map(ref =>
      parseMotion3(readJson<CubismMotion3Json>(path.join(dir, ref.file)), ref.id),
    )
    variants.push({ name, spec, atlases, clips })
  }
  return variants
}

function chainOf(spec: Live2DModelSpec, deformerId: string | undefined): string[] {
  const parents = new Map(spec.deformers.map(d => [d.id, d.parentId]))
  const out: string[] = []
  let cur = deformerId
  while (cur) {
    out.push(cur)
    cur = parents.get(cur) ?? undefined
  }
  return out
}

function headDeformers(spec: Live2DModelSpec): Set<string> {
  const face = spec.meshes.find(m => m.id === 'face_base')
  const neck = spec.meshes.find(m => m.id === 'neck')
  if (!face || !neck) return new Set()
  const neckChain = new Set(chainOf(spec, neck.parentDeformerId))
  return new Set(chainOf(spec, face.parentDeformerId).filter(d => !neckChain.has(d)))
}

function rigOf(model: Live2DModel) {
  const head = headDeformers(model.spec)
  const chains = model.meshes.map(m => chainOf(model.spec, m.spec.parentDeformerId))
  return {
    onHead: chains.map(c => c.some(d => head.has(d))),
    keys: chains.map(c => c.join('>')),
    order: model.meshes.map(m => m.baseDrawOrder),
  }
}

function poseParts(
  spec: Live2DModelSpec,
  triggers: Map<string, number>,
): [string, Map<string, number>] {
  const parts = new Map<string, number>()
  const names: string[] = []
  for (const group of spec.pose?.groups ?? []) {
    let pick = 0
    let best = 0.5
    group.forEach((entry, i) => {
      const v = triggers.get(entry.id) ?? 0
      if (v >= best) {
        best = v
        pick = i
      }
    })
    group.forEach((entry, i) => {
      const on = i === pick ? 1 : 0
      parts.set(entry.id, on)
      for (const link of entry.link ?? []) {
        if (on || !parts.has(link)) parts.set(link, on)
      }
    })
    names.push(group[pick]!.id)
  }
  return [names.join('+'), parts]
}

function baseParts(spec: Live2DModelSpec): Map<string, number> {
  const fallback = spec.expressions?.find(e => e.id === 'default') ?? spec.expressions?.[0]
  return new Map(Object.entries(fallback?.spec?.partOpacities ?? {}))
}

function clipParams(clip: MotionClip, t: number): Map<string, number> {
  const out = new Map<string, number>()
  for (const track of clip.tracks) {
    if (track.target === 'Parameter') out.set(track.id, sampleSegments(track.segments, t))
  }
  return out
}

function clipTriggers(clip: MotionClip, t: number): Map<string, number> {
  const out = new Map<string, number>()
  for (const track of clip.tracks) {
    if (track.target === 'PartOpacity') out.set(track.id, sampleSegments(track.segments, t))
  }
  return out
}

function posesOf(variant: Variant): Map<string, Map<string, number>> {
  const poses = new Map<string, Map<string, number>>()
  const add = (triggers: Map<string, number>) => {
    const [name, parts] = poseParts(variant.spec, triggers)
    if (!poses.has(name)) poses.set(name, parts)
  }
  add(new Map())
  for (const clip of variant.clips) {
    for (let k = 1; k < 8; k++) add(clipTriggers(clip, (clip.duration * k) / 8))
  }
  return poses
}

function sweepSamples(variant: Variant, steps: number): Sample[] {
  const { spec } = variant
  const out: Sample[] = []
  for (const clip of variant.clips) {
    for (let k = 1; k <= steps; k++) {
      const t = (clip.duration * k) / (steps + 1)
      const [pose, poseMap] = poseParts(spec, clipTriggers(clip, t))
      out.push({
        label: `${clip.id}@${t.toFixed(2)}`,
        pose,
        params: clipParams(clip, t),
        parts: new Map([...baseParts(spec), ...poseMap]),
      })
    }
  }
  return out
}

function realSamples(variant: Variant, count: number, seed: number): Sample[] {
  const rand = rng(seed)
  const { spec, clips } = variant
  const ranges = new Map(spec.parameters.map(p => [p.id, p]))
  const out: Sample[] = []
  for (let i = 0; i < count; i++) {
    const clip = clips[Math.floor(rand() * clips.length)]!
    const t = rand() * clip.duration
    const params = clipParams(clip, t)
    const expr = spec.expressions?.[Math.floor(rand() * (spec.expressions?.length ?? 1))]
    for (const p of expr?.spec?.parameters ?? []) {
      const cur = params.get(p.id) ?? ranges.get(p.id)?.defaultValue ?? 0
      params.set(
        p.id,
        p.blend === 'Multiply' ? cur * p.value : p.blend === 'Add' ? cur + p.value : p.value,
      )
    }
    const gx = rand() * 2 - 1
    const gy = rand() * 2 - 1
    for (const b of spec.lookAt?.bindings ?? []) {
      let delta = 0
      if (b.scaleX) delta += gx * b.scaleX
      if (b.scaleY) delta += gy * b.scaleY
      if (b.scaleYPos !== undefined || b.scaleYNeg !== undefined) {
        delta += gy >= 0 ? gy * (b.scaleYPos ?? 0) : gy * (b.scaleYNeg ?? 0)
      }
      if (b.scaleXY) delta += gx * gy * b.scaleXY
      params.set(
        b.paramId,
        (params.get(b.paramId) ?? ranges.get(b.paramId)?.defaultValue ?? 0) + delta,
      )
    }
    const [pose, poseMap] = poseParts(spec, clipTriggers(clip, t))
    const exprParts = Object.entries(expr?.spec?.partOpacities ?? {}) as [string, number][]
    const parts = new Map([...baseParts(spec), ...exprParts, ...poseMap])
    out.push({ label: `${clip.id}@${t.toFixed(2)}+${expr?.id ?? '-'}`, pose, params, parts })
  }
  return out
}

function fullSamples(variant: Variant, count: number, seed: number): Sample[] {
  const rand = rng(seed)
  const poses = [...posesOf(variant)]
  const out: Sample[] = []
  for (let i = 0; i < count; i++) {
    const params = new Map<string, number>()
    for (const p of variant.spec.parameters) params.set(p.id, p.min + rand() * (p.max - p.min))
    const [pose, poseMap] = poses[Math.floor(rand() * poses.length)]!
    out.push({
      label: `full#${i}`,
      pose,
      params,
      parts: new Map([...baseParts(variant.spec), ...poseMap]),
    })
  }
  return out
}

function restSample(variant: Variant, pose: string, poseMap: Map<string, number>): Sample {
  return {
    label: `rest:${pose}`,
    pose,
    params: new Map(),
    parts: new Map([...baseParts(variant.spec), ...poseMap]),
  }
}

function apply(model: Live2DModel, sample: Sample) {
  model.reset()
  for (const [id, v] of sample.parts) model.parts.setById(id, v)
  for (const [id, v] of sample.params) model.params.setById(id, v)
  model.update()
}

function cover(
  model: Live2DModel,
  index: number,
  atlases: Atlas[],
  visit: (
    p: number,
    w: [number, number, number],
    t: [number, number, number],
    texel: number,
  ) => void,
) {
  const mesh = model.meshes[index]!
  const atlas = atlases[mesh.textureIndex]!
  const pos = mesh.deformedPositions
  const uv = mesh.uvs
  const idx = mesh.indices
  for (let k = 0; k < idx.length; k += 3) {
    const t: [number, number, number] = [idx[k]!, idx[k + 1]!, idx[k + 2]!]
    const x0 = pos[t[0] * 2]! * SCALE
    const y0 = pos[t[0] * 2 + 1]! * SCALE
    const x1 = pos[t[1] * 2]! * SCALE
    const y1 = pos[t[1] * 2 + 1]! * SCALE
    const x2 = pos[t[2] * 2]! * SCALE
    const y2 = pos[t[2] * 2 + 1]! * SCALE
    const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
    if (Math.abs(area) < 1e-6) continue
    const minX = Math.max(0, Math.floor(Math.min(x0, x1, x2)))
    const maxX = Math.min(W - 1, Math.ceil(Math.max(x0, x1, x2)))
    const minY = Math.max(0, Math.floor(Math.min(y0, y1, y2)))
    const maxY = Math.min(H - 1, Math.ceil(Math.max(y0, y1, y2)))
    for (let py = minY; py <= maxY; py++) {
      for (let px = minX; px <= maxX; px++) {
        const cx = px + 0.5
        const cy = py + 0.5
        const w0 = ((x1 - cx) * (y2 - cy) - (x2 - cx) * (y1 - cy)) / area
        const w1 = ((x2 - cx) * (y0 - cy) - (x0 - cx) * (y2 - cy)) / area
        const w2 = 1 - w0 - w1
        if (w0 < -1e-4 || w1 < -1e-4 || w2 < -1e-4) continue
        const u = w0 * uv[t[0] * 2]! + w1 * uv[t[1] * 2]! + w2 * uv[t[2] * 2]!
        const v = w0 * uv[t[0] * 2 + 1]! + w1 * uv[t[1] * 2 + 1]! + w2 * uv[t[2] * 2 + 1]!
        const tx = Math.min(atlas.width - 1, Math.max(0, Math.floor(u * atlas.width)))
        const ty = Math.min(atlas.height - 1, Math.max(0, Math.floor(v * atlas.height)))
        visit(py * W + px, [w0, w1, w2], t, ty * atlas.width + tx)
      }
    }
  }
}

function maskOf(model: Live2DModel, index: number, atlases: Atlas[]): Uint8Array {
  const out = new Uint8Array(W * H)
  const mesh = model.meshes[index]!
  const data = atlases[mesh.textureIndex]!.data
  cover(model, index, atlases, (p, _w, _t, texel) => {
    if (data[texel * 4 + 3]! >= 128) out[p] = 1
  })
  return out
}

function render(model: Live2DModel, atlases: Atlas[], rest: Float32Array[] | null): Frame {
  const n = W * H
  const frame: Frame = {
    owner: new Int16Array(n).fill(-1),
    second: new Int16Array(n).fill(-1),
    line: new Uint8Array(n),
    restX: new Float32Array(n),
    restY: new Float32Array(n),
    rgb: new Float32Array(n * 3).fill(255),
    cells: model.meshes.map(() => null),
  }
  const clipCache = new Map<number, Uint8Array>()
  for (let o = 0; o < model.drawOrderIndices.length; o++) {
    const i = model.drawOrderIndices[o]!
    const mesh = model.meshes[i]!
    if (mesh.liveOpacity < 0.01 || mesh.blendMode !== 'normal') continue
    const atlas = atlases[mesh.textureIndex]!
    let clip: Uint8Array | null = null
    if (mesh.maskIndices.length > 0) {
      clip = new Uint8Array(n)
      for (const mi of mesh.maskIndices) {
        let m = clipCache.get(mi)
        if (!m) {
          m = maskOf(model, mi, atlases)
          clipCache.set(mi, m)
        }
        for (let p = 0; p < n; p++) if (m[p]) clip[p] = 1
      }
    }
    const solid = mesh.liveOpacity >= ALPHA_CUT
    const cells: number[] = []
    const restPos = rest?.[i]
    cover(model, i, atlases, (p, w, t, texel) => {
      if (clip && (clip[p] === 1) === mesh.invertMask) return
      const a = (atlas.data[texel * 4 + 3]! / 255) * mesh.liveOpacity
      if (a <= 0) return
      for (let c = 0; c < 3; c++)
        frame.rgb[p * 3 + c] = frame.rgb[p * 3 + c]! * (1 - a) + atlas.data[texel * 4 + c]! * a
      if (!solid || a < ALPHA_CUT) return
      if (frame.owner[p] !== i) {
        frame.second[p] = frame.owner[p]!
        cells.push(p)
      }
      frame.owner[p] = i
      frame.line[p] = atlas.line[texel]!
      if (restPos) {
        frame.restX[p] =
          w[0] * restPos[t[0] * 2]! + w[1] * restPos[t[1] * 2]! + w[2] * restPos[t[2] * 2]!
        frame.restY[p] =
          w[0] * restPos[t[0] * 2 + 1]! +
          w[1] * restPos[t[1] * 2 + 1]! +
          w[2] * restPos[t[2] * 2 + 1]!
      }
    })
    if (solid) frame.cells[i] = Int32Array.from(cells)
  }
  return frame
}

function close(
  a: Int32Array | null,
  b: Int32Array | null,
  reveal: (p: number) => boolean,
): number[] {
  const r = 4
  const all = [a ?? new Int32Array(), b ?? new Int32Array()]
  let x0 = W
  let y0 = H
  let x1 = -1
  let y1 = -1
  for (const list of all) {
    for (const p of list) {
      const x = p % W
      const y = (p / W) | 0
      if (x < x0) x0 = x
      if (x > x1) x1 = x
      if (y < y0) y0 = y
      if (y > y1) y1 = y
    }
  }
  if (x1 < 0) return []
  x0 = Math.max(0, x0 - r)
  y0 = Math.max(0, y0 - r)
  x1 = Math.min(W - 1, x1 + r)
  y1 = Math.min(H - 1, y1 + r)
  const bw = x1 - x0 + 1
  const bh = y1 - y0 + 1
  const local = new Uint8Array(bw * bh)
  for (const list of all) for (const p of list) local[(((p / W) | 0) - y0) * bw + (p % W) - x0] = 1
  const pass = (src: Uint8Array, horizontal: boolean, grow: boolean) => {
    const dst = new Uint8Array(bw * bh)
    for (let y = 0; y < bh; y++) {
      for (let x = 0; x < bw; x++) {
        let v = grow ? 0 : 1
        for (let k = -r; k <= r; k++) {
          const xx = horizontal ? x + k : x
          const yy = horizontal ? y : y + k
          const s = xx < 0 || yy < 0 || xx >= bw || yy >= bh ? 0 : src[yy * bw + xx]!
          if (grow ? s : !s) {
            v = grow ? 1 : 0
            break
          }
        }
        dst[y * bw + x] = v
      }
    }
    return dst
  }
  const closed = pass(pass(pass(pass(local, true, true), false, true), true, false), false, false)
  const out: number[] = []
  for (let y = 0; y < bh; y++) {
    for (let x = 0; x < bw; x++) {
      if (!closed[y * bw + x] || local[y * bw + x]) continue
      const p = (y + y0) * W + x + x0
      if (reveal(p)) out.push(p)
    }
  }
  return out
}

function solid(px: number[]): number[] {
  const set = new Set(px)
  return px.filter(p => {
    const x = p % W
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (x + dx < 0 || x + dx >= W || !set.has(p + dy * W + dx)) return false
      }
    }
    return true
  })
}

function clusters(px: number[], min: number): number[] {
  const left = new Set(px)
  const out: number[] = []
  for (const start of px) {
    if (!left.has(start)) continue
    left.delete(start)
    const part = [start]
    for (let k = 0; k < part.length; k++) {
      const p = part[k]!
      const x = p % W
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const q = p + dy * W + dx
          if (x + dx < 0 || x + dx >= W || !left.has(q)) continue
          left.delete(q)
          part.push(q)
        }
      }
    }
    if (part.length >= min) out.push(...part)
  }
  return out
}

function gapsOf(model: Live2DModel, joint: Joint, frame: Frame): number[] {
  const rig = rigOf(model)
  const floor = Math.min(rig.order[joint.a]!, rig.order[joint.b]!)
  return close(frame.cells[joint.a]!, frame.cells[joint.b]!, p => {
    if (!joint.band.has(p)) return false
    const o = frame.owner[p]!
    return o < 0 || (rig.onHead[o]! && rig.order[o]! < floor)
  })
}

function jointsOf(model: Live2DModel, rest: Frame): Joint[] {
  const rig = rigOf(model)
  const bands = new Map<string, Set<number>>()
  for (let p = 0; p < rest.owner.length; p++) {
    const a = rest.owner[p]!
    const b = rest.second[p]!
    if (a < 0 || b < 0 || rig.onHead[a] || rig.onHead[b] || rig.keys[a] === rig.keys[b]) continue
    const key = `${a}:${b}`
    let band = bands.get(key)
    if (!band) {
      band = new Set()
      bands.set(key, band)
    }
    band.add(p)
  }
  const joints: Joint[] = []
  for (const [key, core] of bands) {
    if (core.size < 30) continue
    const [a, b] = key.split(':').map(Number) as [number, number]
    const band = new Set<number>()
    for (const p of core) {
      const x = p % W
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) if (x + dx >= 0 && x + dx < W) band.add(p + dy * W + dx)
      }
    }
    const joint: Joint = { a, b, band, base: 0 }
    joint.base = solid(gapsOf(model, joint, rest)).length
    joints.push(joint)
  }
  return joints
}

function strokes(model: Live2DModel, rest: Frame, frame: Frame): Map<string, number[]> {
  const rig = rigOf(model)
  const out = new Map<string, number[]>()
  for (let p = 0; p < frame.owner.length; p++) {
    const o = frame.owner[p]!
    if (o < 0 || rig.onHead[o] || !frame.line[p] || !rest.cells[o]) continue
    const rx = Math.round(frame.restX[p]! * SCALE - 0.5)
    const ry = Math.round(frame.restY[p]! * SCALE - 0.5)
    if (rx < 0 || ry < 0 || rx >= W || ry >= H) continue
    const cover = rest.owner[ry * W + rx]!
    if (cover < 0 || cover === o || rig.onHead[cover]) continue
    let seen = false
    for (let dy = -1; dy <= 1 && !seen; dy++) {
      for (let dx = -1; dx <= 1 && !seen; dx++) {
        const x = rx + dx
        const y = ry + dy
        if (x >= 0 && y >= 0 && x < W && y < H && rest.owner[y * W + x] === o) seen = true
      }
    }
    if (seen) continue
    let traced = false
    for (let dy = -2; dy <= 2 && !traced; dy++) {
      for (let dx = -2; dx <= 2 && !traced; dx++) {
        const x = rx + dx
        const y = ry + dy
        if (x < 0 || y < 0 || x >= W || y >= H) continue
        const q = y * W + x
        if (rest.line[q] && rest.owner[q] === cover) traced = true
      }
    }
    if (!traced) continue
    const id = model.meshes[o]!.spec.id
    const list = out.get(id) ?? []
    list.push(p)
    out.set(id, list)
  }
  return out
}

function broken(model: Live2DModel): string[] {
  const out: string[] = []
  for (const mesh of model.meshes) {
    if (mesh.liveOpacity < ALPHA_CUT) continue
    const pos = mesh.deformedPositions
    for (let i = 0; i < pos.length; i++) {
      const v = pos[i]!
      if (!Number.isFinite(v) || v < -2000 || v > 3000) {
        out.push(mesh.spec.id)
        break
      }
    }
  }
  return out
}

function dump(name: string, frame: Frame, marks: number[]) {
  if (!OUT_DIR) return
  fs.mkdirSync(OUT_DIR, { recursive: true })
  const png = new PNG({ width: W, height: H })
  for (let p = 0; p < W * H; p++) {
    for (let c = 0; c < 3; c++) png.data[p * 4 + c] = Math.round(frame.rgb[p * 3 + c]!)
    png.data[p * 4 + 3] = 255
  }
  for (const p of marks) {
    png.data[p * 4] = 255
    png.data[p * 4 + 1] = 0
    png.data[p * 4 + 2] = 200
  }
  fs.writeFileSync(
    path.join(OUT_DIR, `${name.replace(/[^a-z0-9@+._-]/gi, '_')}.png`),
    PNG.sync.write(png),
  )
}

function scan(variant: Variant, samples: Sample[]): Finding[] {
  const findings: Finding[] = []
  const poses = posesOf(variant)
  const restModel = new Live2DModel(variant.spec)
  const model = new Live2DModel(variant.spec)
  const rests = new Map<string, Rest>()
  const restOf = (pose: string, poseMap: Map<string, number>) => {
    let r = rests.get(pose)
    if (r) return r
    apply(restModel, restSample(variant, pose, poseMap))
    const pos = restModel.meshes.map(m => Float32Array.from(m.deformedPositions))
    const frame = render(restModel, variant.atlases, null)
    r = { frame, pos, joints: jointsOf(restModel, frame) }
    rests.set(pose, r)
    return r
  }
  for (const sample of samples) {
    const rest = restOf(sample.pose, poses.get(sample.pose) ?? new Map(sample.parts))
    apply(model, sample)
    const bad = broken(model)
    if (bad.length)
      findings.push({
        variant: variant.name,
        sample: sample.label,
        kind: 'geometry',
        meshes: bad,
        pixels: 0,
      })
    const frame = render(model, variant.atlases, rest.pos)
    const marks: number[] = []
    for (const joint of rest.joints) {
      const px = gapsOf(model, joint, frame)
      const n = solid(px).length - joint.base
      if (n < SEAM_MIN_PX) continue
      const meshes = [model.meshes[joint.a]!.spec.id, model.meshes[joint.b]!.spec.id]
      findings.push({
        variant: variant.name,
        sample: sample.label,
        kind: 'seam',
        meshes,
        pixels: n,
      })
      marks.push(...px)
    }
    for (const [id, px] of strokes(model, rest.frame, frame)) {
      const run = clusters(px, 3)
      if (run.length < LINE_MIN_PX) continue
      findings.push({
        variant: variant.name,
        sample: sample.label,
        kind: 'stroke',
        meshes: [id],
        pixels: run.length,
      })
      marks.push(...run)
    }
    if (marks.length) dump(`${variant.name}-${sample.label}`, frame, marks)
  }
  return findings
}

function faceMisses(variant: Variant): string[] {
  const head = headDeformers(variant.spec)
  if (head.size === 0) return []
  const model = new Live2DModel(variant.spec)
  apply(model, restSample(variant, 'rest', new Map()))
  const faceMesh = model.meshes.find(m => m.spec.id === 'face_base')!
  const fp = faceMesh.deformedPositions
  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity
  for (let i = 0; i < fp.length; i += 2) {
    minX = Math.min(minX, fp[i]!)
    maxX = Math.max(maxX, fp[i]!)
    minY = Math.min(minY, fp[i + 1]!)
    maxY = Math.max(maxY, fp[i + 1]!)
  }
  const insetX = (maxX - minX) * 0.1
  const insetY = (maxY - minY) * 0.1
  const out: string[] = []
  for (const mesh of model.meshes) {
    if (mesh.baseDrawOrder <= faceMesh.baseDrawOrder) continue
    if (model.parts.getEffective(mesh.partIndex) < ALPHA_CUT) continue
    const pos = mesh.deformedPositions
    let cx = 0
    let cy = 0
    for (let i = 0; i < pos.length; i += 2) {
      cx += pos[i]!
      cy += pos[i + 1]!
    }
    cx /= pos.length / 2
    cy /= pos.length / 2
    if (cx < minX + insetX || cx > maxX - insetX || cy < minY + insetY || cy > maxY - insetY)
      continue
    if (!chainOf(variant.spec, mesh.spec.parentDeformerId).some(d => head.has(d)))
      out.push(mesh.spec.id)
  }
  return out
}

function summary(findings: Finding[]): string {
  const groups = new Map<string, { hits: number; max: number; sample: string }>()
  for (const f of findings) {
    const key = `${f.variant} ${f.kind} [${f.meshes.join(' / ')}]`
    const g = groups.get(key) ?? { hits: 0, max: 0, sample: f.sample }
    g.hits += 1
    if (f.pixels >= g.max) {
      g.max = f.pixels
      g.sample = f.sample
    }
    groups.set(key, g)
  }
  return [...groups]
    .sort((x, y) => y[1].max - x[1].max)
    .slice(0, 80)
    .map(([key, g]) => `${key} x${g.hits} max ${g.max}px @ ${g.sample}`)
    .join('\n')
}

const VARIANTS = await loadVariants()

describe('mascot rig scan', () => {
  it('keeps every facial layer on the head deformer chain', () => {
    for (const variant of VARIANTS) {
      expect(faceMisses(variant), `${variant.name} facial layers off the head chain`).toEqual([])
    }
  })

  it.runIf(OUT_DIR !== undefined)(
    'keeps every motion clip and realistic expression and gaze mix free of seams and exposed underpaint',
    () => {
      const findings = VARIANTS.flatMap((variant, i) =>
        scan(variant, [
          ...sweepSamples(variant, SWEEP_STEPS),
          ...realSamples(variant, REAL_SAMPLES, 7 + i),
        ]),
      )
      expect(findings, summary(findings)).toEqual([])
    },
    300_000,
  )

  it.runIf(FULL_SAMPLES > 0)(
    'keeps full parameter ranges free of seams and exposed underpaint',
    () => {
      const findings = VARIANTS.flatMap((variant, i) =>
        scan(variant, fullSamples(variant, FULL_SAMPLES, 101 + i)),
      )
      expect(findings, summary(findings)).toEqual([])
    },
    1_200_000,
  )
})
