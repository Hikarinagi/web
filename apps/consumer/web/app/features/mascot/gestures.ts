import type { Live2DRuntime, MotionSide } from '@hikarinagi/live2d-core'
import type { MascotCharacterId, MascotHitZone } from './bus'
import { getProfile, resolveZoneRule } from './config'

type CoreModule = typeof import('@hikarinagi/live2d-core')

const HEADPAT_DIST_PX = 180
const HEADPAT_COOLDOWN_MS = 6500
const STROKE_DIST_PX = 48
const STROKE_COOLDOWN_MS = 3000
const DRAG_THRESHOLD_PX = 6
const TOUCH_SIDE_DEADZONE = 0.12
const TOUCH_FRESH_MS = 1200

interface ActiveDrag {
  readonly zone: MascotHitZone
  readonly rigId: string
  readonly releaseClip: string | null
}

export interface StageGestureContext {
  getCore: () => CoreModule | null
  getRuntime: () => Live2DRuntime | null
  getCanvas: () => HTMLCanvasElement | null
  getCharacter: () => MascotCharacterId
  isActive: () => boolean
  isReady: () => boolean
  isDozing: () => boolean
  isGazeEnabled: () => boolean
  getLastWakeAt: () => number
  getClipSeq: () => number
  recordStreak: (zone: MascotHitZone) => number
  onHoverChange: (over: boolean, zone: MascotHitZone | null, draggable: boolean) => void
  onDragChange: (dragging: boolean) => void
  onInteract: (zone: MascotHitZone, streak: number) => void
}

export function createSideResolver() {
  let lastSide: MotionSide | 'center' = 'center'
  let lastZone: MascotHitZone | null = null
  let lastAt = 0
  let lastDirectionalKey: string | null = null

  function record(
    canvasX: number,
    canvasWidth: number,
    zone: MascotHitZone | null,
    now = Date.now(),
  ) {
    const half = Math.max(1, canvasWidth * 0.5)
    const norm = (canvasX - half) / half
    lastSide =
      norm < -TOUCH_SIDE_DEADZONE ? 'left' : norm > TOUCH_SIDE_DEADZONE ? 'right' : 'center'
    lastZone = zone
    lastAt = now
  }

  function consume(now = Date.now()): MotionSide | 'auto' {
    if (now - lastAt >= TOUCH_FRESH_MS || lastSide === 'center' || !lastZone) {
      lastDirectionalKey = null
      return 'auto'
    }
    const key = `${lastZone}:${lastSide}`
    if (key === lastDirectionalKey) return 'auto'
    lastDirectionalKey = key
    return lastSide
  }

  return { record, consume }
}

const sharedSide = createSideResolver()

export function createStageGestures(ctx: StageGestureContext) {
  let activeDrag: ActiveDrag | null = null
  let dragStartX = 0
  let dragStartY = 0
  let downZone: MascotHitZone | null = null
  let downMoved = false
  let wokeOnDown = false
  let strokingZone: 'head' | 'hair' | 'cheek' | null = null
  let strokeDist = 0
  let strokeLastX = 0
  let strokeLastY = 0
  let lastStrokeAt = 0
  let headpatDist = 0
  let lastPatX = 0
  let lastPatAt = 0
  let overModel = false

  function getDragConfig(zone: MascotHitZone | null): ActiveDrag | null {
    if (!zone) return null
    const profile = getProfile(ctx.getCharacter())
    const matched = profile ? resolveZoneRule(profile, zone) : null
    if (!matched?.rule.draggable || !matched.rule.dragRig) return null
    return {
      zone,
      rigId: matched.rule.dragRig,
      releaseClip: matched.rule.dragReleaseClip ?? null,
    }
  }

  function recordTouch(canvasX: number, zone: MascotHitZone | null) {
    const width = ctx.getRuntime()?.controller.getModelSpec()?.canvasWidth ?? 864
    sharedSide.record(canvasX, width, zone)
  }

  function consumeSide(): MotionSide | 'auto' {
    return sharedSide.consume()
  }

  function triggerTap(zone: MascotHitZone) {
    const runtime = ctx.getRuntime()
    if (!runtime) return
    runtime.notifyActivity(1.5)
    ctx.onInteract(zone, ctx.recordStreak(zone))
  }

  function injectStrokeImpulse(runtime: Live2DRuntime, stepDx: number) {
    const rigs = runtime.controller.getModelSpec()?.physics?.PhysicsSettings ?? []
    const impulse = Math.max(-0.28, Math.min(0.28, stepDx * 0.015))
    let applied = 0
    for (const rig of rigs) {
      if (!rig.Id.startsWith('hair')) continue
      runtime.controller.injectImpulse(rig.Id, impulse * (applied === 0 ? 1 : 0.8), 0)
      applied += 1
      if (applied >= 2) break
    }
    if (applied > 0) runtime.notifyActivity(1)
  }

  function onPointerDown(event: PointerEvent) {
    const runtime = ctx.getRuntime()
    if (!runtime || !ctx.isActive()) return
    wokeOnDown = ctx.isDozing()
    if (wokeOnDown) {
      downZone = null
      activeDrag = null
      ctx.onDragChange(false)
      runtime.notifyActivity(1.5)
      return
    }
    const hit = runtime.controller.hitTest(event.clientX, event.clientY)
    const zone = hit.hitAreaName
    if (!hit.hit || !zone) return
    recordTouch(hit.canvasX, zone)
    downZone = zone
    downMoved = false
    dragStartX = event.clientX
    dragStartY = event.clientY
    runtime.notifyActivity(1.5)

    const drag = getDragConfig(zone)
    if (drag) {
      activeDrag = drag
      ctx.onDragChange(true)
      ctx.getCanvas()?.setPointerCapture?.(event.pointerId)
    } else if (zone === 'head' || zone === 'hair' || zone === 'cheek') {
      strokingZone = zone
      strokeDist = 0
      strokeLastX = event.clientX
      strokeLastY = event.clientY
    }
  }

  function onPointerMove(event: PointerEvent) {
    const runtime = ctx.getRuntime()
    const core = ctx.getCore()
    const canvas = ctx.getCanvas()
    if (!runtime || !core || !canvas || !ctx.isActive() || !ctx.isReady()) return
    const rect = canvas.getBoundingClientRect()

    if (ctx.isGazeEnabled()) {
      const [nx, ny] = core.computeLookTarget(
        event.clientX,
        event.clientY,
        { x: rect.left, y: rect.top, w: rect.width, h: rect.height },
        window.innerWidth,
        window.innerHeight,
      )
      runtime.controller.setLookTarget(nx, ny)
    }

    if (activeDrag) {
      const [dx, dy] = core.computeDragDelta(
        dragStartX,
        dragStartY,
        event.clientX,
        event.clientY,
        52,
        1.25,
      )
      downMoved =
        Math.hypot(event.clientX - dragStartX, event.clientY - dragStartY) > DRAG_THRESHOLD_PX
      runtime.controller.setDragTarget(activeDrag.rigId, dx, dy)
      runtime.notifyActivity(1)
      return
    }

    if (strokingZone) {
      const stepDx = event.clientX - strokeLastX
      const stepDy = event.clientY - strokeLastY
      strokeLastX = event.clientX
      strokeLastY = event.clientY
      strokeDist += Math.hypot(stepDx, stepDy)
      if (Math.hypot(event.clientX - dragStartX, event.clientY - dragStartY) > DRAG_THRESHOLD_PX) {
        downMoved = true
      }
      if (Math.abs(stepDx) > 0.5) injectStrokeImpulse(runtime, stepDx)
      const now = Date.now()
      if (strokeDist >= STROKE_DIST_PX && now - lastStrokeAt >= STROKE_COOLDOWN_MS) {
        strokeDist = 0
        lastStrokeAt = now
        downMoved = true
        const strokeHit = runtime.controller.hitTest(event.clientX, event.clientY)
        if (strokeHit.hit) recordTouch(strokeHit.canvasX, strokeHit.hitAreaName)
        triggerTap(strokingZone === 'cheek' ? 'cheek' : 'head')
      }
      return
    }

    const inside =
      event.clientX >= rect.left &&
      event.clientX <= rect.right &&
      event.clientY >= rect.top &&
      event.clientY <= rect.bottom

    if (!inside) {
      overModel = false
      ctx.onHoverChange(false, null, false)
      headpatDist = 0
      return
    }

    const hit = runtime.controller.hitTest(event.clientX, event.clientY)
    const zone = hit.hitAreaName
    overModel = hit.hit
    ctx.onHoverChange(hit.hit, zone, hit.hit && Boolean(getDragConfig(zone)))

    if (hit.hit && zone === 'head') {
      if (lastPatX !== 0) headpatDist += Math.abs(event.clientX - lastPatX)
      lastPatX = event.clientX
      const now = Date.now()
      if (headpatDist >= HEADPAT_DIST_PX && now - lastPatAt >= HEADPAT_COOLDOWN_MS) {
        headpatDist = 0
        lastPatAt = now
        recordTouch(hit.canvasX, 'head')
        ctx.onInteract('head', 1)
      }
    } else {
      headpatDist = 0
      lastPatX = 0
    }
  }

  function onPointerUp() {
    const runtime = ctx.getRuntime()
    const core = ctx.getCore()
    if (!runtime || !core) return
    if (wokeOnDown) {
      wokeOnDown = false
      downZone = null
      return
    }
    if (activeDrag) {
      const drag = activeDrag
      activeDrag = null
      ctx.onDragChange(false)
      runtime.controller.clearDragTarget(drag.rigId)
      const prevClipSeq = ctx.getClipSeq()
      ctx.onInteract(drag.zone, ctx.recordStreak(drag.zone))
      if (drag.releaseClip && ctx.getClipSeq() === prevClipSeq) {
        runtime.controller.playMotion(drag.releaseClip, {
          priority: core.MOTION_PRIORITY.FORCE,
          side: consumeSide(),
        })
      }
      downZone = null
      strokingZone = null
      return
    }
    strokingZone = null
    strokeDist = 0
    if (downZone && !downMoved) triggerTap(downZone)
    downZone = null
  }

  function onWindowTouch(event: PointerEvent) {
    const runtime = ctx.getRuntime()
    const lastWakeAt = ctx.getLastWakeAt()
    if (
      event.pointerType !== 'touch' ||
      overModel ||
      !runtime ||
      !ctx.isActive() ||
      ctx.isDozing() ||
      (lastWakeAt > 0 && Date.now() - lastWakeAt < 450)
    ) {
      return
    }
    const hit = runtime.controller.hitTest(event.clientX, event.clientY)
    if (hit.hit && hit.hitAreaName) {
      recordTouch(hit.canvasX, hit.hitAreaName)
      triggerTap(hit.hitAreaName)
    }
  }

  return {
    consumeSide,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onWindowTouch,
  }
}
