import { evalBezier1D } from '../math/bezier.js'
import { clamp, lerp } from '../math/filters.js'
import type {
  CubismExp3Json,
  CubismMotion3Json,
  CubismPose3Json,
  ExpressionBlendMode,
  ExpressionParamOp,
  ExpressionSpec,
  MotionClip,
  MotionEvent,
  MotionSegment,
  MotionSide,
  MotionTrack,
  PosePartEntrySpec,
  PoseSpec,
} from '../schema/types.js'

export function parseSegments(raw: readonly number[], restricted = true): MotionSegment[] {
  const segments: MotionSegment[] = []
  if (!Array.isArray(raw) || raw.length < 2) return segments

  let t0 = raw[0]
  let v0 = raw[1]
  if (t0 === undefined || v0 === undefined || !Number.isFinite(t0) || !Number.isFinite(v0)) {
    return segments
  }

  if (raw.length === 2) {
    segments.push({ kind: 'linear', t0, v0, t1: t0, v1: v0 })
    return segments
  }

  let i = 2
  while (i < raw.length) {
    const segType = raw[i++]
    if (segType === 1) {
      if (i + 5 >= raw.length) break
      const t1 = raw[i++]!
      const v1 = raw[i++]!
      const t2 = raw[i++]!
      const v2 = raw[i++]!
      const t3 = raw[i++]!
      const v3 = raw[i++]!
      if (
        !Number.isFinite(t1) ||
        !Number.isFinite(v1) ||
        !Number.isFinite(t2) ||
        !Number.isFinite(v2) ||
        !Number.isFinite(t3) ||
        !Number.isFinite(v3)
      ) {
        break
      }
      segments.push({ kind: 'bezier', t0, v0, t1, v1, t2, v2, t3, v3, restricted })
      t0 = t3
      v0 = v3
    } else if (segType === 0 || segType === 2 || segType === 3) {
      if (i + 1 >= raw.length) break
      const t1 = raw[i++]!
      const v1 = raw[i++]!
      if (!Number.isFinite(t1) || !Number.isFinite(v1)) break
      const kind = segType === 0 ? 'linear' : segType === 2 ? 'stepped' : 'inverseStepped'
      segments.push({ kind, t0, v0, t1, v1 })
      t0 = t1
      v0 = v1
    } else {
      break
    }
  }

  if (segments.length === 0) {
    segments.push({ kind: 'linear', t0, v0, t1: t0, v1: v0 })
  }
  return segments
}

function solveBezierU(time: number, t0: number, t1: number, t2: number, t3: number): number {
  const span = t3 - t0
  if (span <= 1e-6) return 1

  let lo = 0
  let hi = 1
  let u = clamp((time - t0) / span, 0, 1)

  for (let i = 0; i < 12; i++) {
    const x = evalBezier1D(u, t0, t1, t2, t3) - time
    if (Math.abs(x) < 1e-6) return u
    if (x < 0) lo = u
    else hi = u

    const s = 1 - u
    const dx = 3 * s * s * (t1 - t0) + 6 * s * u * (t2 - t1) + 3 * u * u * (t3 - t2)
    if (Math.abs(dx) > 1e-6) {
      const next = u - x / dx
      u = next > lo && next < hi ? next : 0.5 * (lo + hi)
    } else {
      u = 0.5 * (lo + hi)
    }
  }
  return u
}

export function sampleSegments(segments: readonly MotionSegment[], time: number): number {
  const first = segments[0]
  if (!first) return 0
  if (time <= first.t0) return first.v0

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i]!
    const endT = seg.kind === 'bezier' ? seg.t3 : seg.t1
    const endV = seg.kind === 'bezier' ? seg.v3 : seg.v1
    if (time <= endT) {
      if (seg.kind === 'stepped') return time < endT ? seg.v0 : endV
      if (seg.kind === 'inverseStepped') return time <= seg.t0 ? seg.v0 : endV
      const span = endT - seg.t0
      if (span <= 1e-6) return endV
      if (seg.kind === 'linear') {
        return lerp(seg.v0, endV, clamp((time - seg.t0) / span, 0, 1))
      }
      const u =
        seg.restricted !== false
          ? clamp((time - seg.t0) / span, 0, 1)
          : solveBezierU(time, seg.t0, seg.t1, seg.t2, seg.t3)
      return evalBezier1D(u, seg.v0, seg.v1, seg.v2, seg.v3)
    }
  }

  const last = segments[segments.length - 1]!
  return last.kind === 'bezier' ? last.v3 : last.v1
}

export function parseMotion3(
  json: CubismMotion3Json,
  id: string,
  options?: {
    group?: string
    loop?: boolean
    fadeIn?: number
    fadeOut?: number
    mirrorable?: boolean
    defaultSide?: MotionSide
  },
): MotionClip {
  const meta = json.Meta
  const duration =
    typeof meta?.Duration === 'number' && Number.isFinite(meta.Duration)
      ? Math.max(0.01, meta.Duration)
      : 0.01
  const fps =
    typeof meta?.Fps === 'number' && Number.isFinite(meta.Fps) && meta.Fps > 0 ? meta.Fps : 30
  const restricted = meta?.AreBeziersRestricted ?? true
  const loop = options?.loop ?? meta?.Loop ?? false
  const fadeIn =
    options?.fadeIn ??
    (typeof meta?.FadeInTime === 'number' &&
    Number.isFinite(meta.FadeInTime) &&
    meta.FadeInTime >= 0
      ? meta.FadeInTime
      : 0.5)
  const fadeOut =
    options?.fadeOut ??
    (typeof meta?.FadeOutTime === 'number' &&
    Number.isFinite(meta.FadeOutTime) &&
    meta.FadeOutTime >= 0
      ? meta.FadeOutTime
      : 0.5)

  const tracks: MotionTrack[] = []
  for (const curve of json.Curves ?? []) {
    if (
      curve.Target !== 'Parameter' &&
      curve.Target !== 'PartOpacity' &&
      curve.Target !== 'Model'
    ) {
      continue
    }
    if (typeof curve.Id !== 'string' || curve.Id.length === 0) continue
    const segments = parseSegments(curve.Segments, restricted)
    if (segments.length === 0) continue

    const cIn =
      typeof curve.FadeInTime === 'number' &&
      Number.isFinite(curve.FadeInTime) &&
      curve.FadeInTime >= 0
        ? curve.FadeInTime
        : undefined
    const cOut =
      typeof curve.FadeOutTime === 'number' &&
      Number.isFinite(curve.FadeOutTime) &&
      curve.FadeOutTime >= 0
        ? curve.FadeOutTime
        : undefined

    tracks.push({
      target: curve.Target,
      id: curve.Id,
      segments,
      ...(cIn !== undefined ? { fadeIn: cIn } : {}),
      ...(cOut !== undefined ? { fadeOut: cOut } : {}),
    })
  }

  const events: MotionEvent[] = []
  for (const ud of json.UserData ?? []) {
    if (typeof ud.Time === 'number' && Number.isFinite(ud.Time) && typeof ud.Value === 'string') {
      events.push({ time: ud.Time, value: ud.Value })
    }
  }
  events.sort((a, b) => a.time - b.time)

  let defaultSide = options?.defaultSide
  if (!defaultSide) {
    for (const paramId of ['ParamAngleZ', 'ParamBodyAngleZ', 'ParamAngleX']) {
      const track = tracks.find(t => t.target === 'Parameter' && t.id === paramId)
      if (!track) continue
      let peak = 0
      const steps = Math.max(8, Math.ceil(duration * 20))
      for (let s = 0; s <= steps; s++) {
        const v = sampleSegments(track.segments, (duration * s) / steps)
        if (Math.abs(v) > Math.abs(peak)) peak = v
      }
      if (Math.abs(peak) > 0.5) {
        defaultSide = peak > 0 ? 'right' : 'left'
        break
      }
    }
  }

  return {
    id,
    ...(options?.group ? { group: options.group } : {}),
    duration,
    fps,
    loop,
    fadeIn,
    fadeOut,
    ...(options?.mirrorable !== undefined ? { mirrorable: options.mirrorable } : {}),
    ...(defaultSide ? { defaultSide } : {}),
    tracks,
    events,
  }
}

export function parseExp3(json: CubismExp3Json, id: string): ExpressionSpec {
  const parameters: ExpressionParamOp[] = []
  for (const p of json.Parameters ?? []) {
    if (typeof p.Id !== 'string' || p.Id.length === 0 || !Number.isFinite(p.Value)) continue
    const blend: ExpressionBlendMode =
      p.Blend === 'Multiply' || p.Blend === 'Overwrite' ? p.Blend : 'Add'
    parameters.push({ id: p.Id, value: p.Value, blend })
  }

  return {
    id,
    fadeInTime:
      typeof json.FadeInTime === 'number' &&
      Number.isFinite(json.FadeInTime) &&
      json.FadeInTime >= 0
        ? json.FadeInTime
        : 0.5,
    fadeOutTime:
      typeof json.FadeOutTime === 'number' &&
      Number.isFinite(json.FadeOutTime) &&
      json.FadeOutTime >= 0
        ? json.FadeOutTime
        : 0.5,
    parameters,
  }
}

export function parsePose3(json: CubismPose3Json): PoseSpec {
  const groups: PosePartEntrySpec[][] = []
  for (const rawGroup of json.Groups ?? []) {
    const group: PosePartEntrySpec[] = []
    for (const item of rawGroup) {
      if (typeof item.Id !== 'string' || item.Id.length === 0) continue
      group.push({
        id: item.Id,
        ...(item.Link && item.Link.length > 0 ? { link: [...item.Link] } : {}),
      })
    }
    if (group.length > 0) groups.push(group)
  }
  return {
    ...(typeof json.FadeInTime === 'number' &&
    Number.isFinite(json.FadeInTime) &&
    json.FadeInTime >= 0
      ? { fadeInTime: json.FadeInTime }
      : {}),
    groups,
  }
}
