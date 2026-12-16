import type { ComponentPublicInstance, Ref } from 'vue'

export const HOVER_OPEN_DELAY_MS = 80
export const HOVER_CLOSE_DELAY_MS = 480
export const HOVER_BRIDGE_PAD_PX = 16

export interface BoxRect {
  left: number
  right: number
  top: number
  bottom: number
}

export function isInHoverBlock(
  x: number,
  y: number,
  rects: readonly (BoxRect | null | undefined)[],
  pad = HOVER_BRIDGE_PAD_PX,
): boolean {
  let left = Infinity
  let right = -Infinity
  let top = Infinity
  let bottom = -Infinity
  let count = 0

  for (const rect of rects) {
    if (!rect || (rect.right <= rect.left && rect.bottom <= rect.top)) continue
    if (rect.left < left) left = rect.left
    if (rect.right > right) right = rect.right
    if (rect.top < top) top = rect.top
    if (rect.bottom > bottom) bottom = rect.bottom
    count += 1
  }

  if (count === 0) return false
  return x >= left - pad && x <= right + pad && y >= top - pad && y <= bottom + pad
}

function resolveEl(target: ComponentPublicInstance | HTMLElement | null): HTMLElement | null {
  if (!target) return null
  if (target instanceof HTMLElement) return target
  const el = target.$el
  return el instanceof HTMLElement ? el : null
}

export interface MascotHoverOptions {
  stageRef: Ref<ComponentPublicInstance | HTMLElement | null>
  railRef: Ref<ComponentPublicInstance | HTMLElement | null>
  active: () => boolean
  locked: () => boolean
}

export function useMascotHover(options: MascotHoverOptions) {
  const hovered = ref(false)
  let openTimer: ReturnType<typeof setTimeout> | null = null
  let closeTimer: ReturnType<typeof setTimeout> | null = null
  let inside = false

  function clearOpen() {
    if (openTimer) {
      clearTimeout(openTimer)
      openTimer = null
    }
  }

  function clearClose() {
    if (closeTimer) {
      clearTimeout(closeTimer)
      closeTimer = null
    }
  }

  function scheduleOpen() {
    clearClose()
    if (hovered.value || openTimer) return
    openTimer = setTimeout(() => {
      openTimer = null
      if (inside && options.active()) hovered.value = true
    }, HOVER_OPEN_DELAY_MS)
  }

  function scheduleClose() {
    clearOpen()
    if (!hovered.value || closeTimer || options.locked()) return
    closeTimer = setTimeout(() => {
      closeTimer = null
      if (!inside && !options.locked()) hovered.value = false
    }, HOVER_CLOSE_DELAY_MS)
  }

  function onMove(event: PointerEvent) {
    if (!options.active()) return
    const stageEl = resolveEl(options.stageRef.value)
    const railEl = hovered.value || options.locked() ? resolveEl(options.railRef.value) : null
    const hit = isInHoverBlock(event.clientX, event.clientY, [
      stageEl?.getBoundingClientRect(),
      railEl?.getBoundingClientRect(),
    ])
    inside = hit
    if (hit) scheduleOpen()
    else scheduleClose()
  }

  function onLeaveWindow() {
    inside = false
    scheduleClose()
  }

  watch(options.locked, isLocked => {
    if (isLocked) {
      clearClose()
      hovered.value = true
    } else if (!inside) {
      scheduleClose()
    }
  })

  watch(options.active, isActive => {
    if (!isActive) {
      clearOpen()
      clearClose()
      inside = false
      hovered.value = false
    }
  })

  if (import.meta.client) {
    useEventListener(window, 'pointermove', onMove, { passive: true })
    useEventListener(document, 'pointerleave', onLeaveWindow, { passive: true })
    useEventListener(document.documentElement, 'mouseleave', onLeaveWindow, { passive: true })
    useEventListener(window, 'blur', onLeaveWindow)
  }

  onScopeDispose(() => {
    clearOpen()
    clearClose()
  })

  return { hovered }
}
