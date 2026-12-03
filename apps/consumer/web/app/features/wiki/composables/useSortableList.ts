import type { ComponentPublicInstance, MaybeRefOrGetter, Ref } from 'vue'
import { createDragPreview, type DragPreview } from '~/utils/drag/preview'

const START_PX = 4
const SHIFT = 'transform var(--hn-duration-fast) var(--hn-ease-move)'
const PREVIEW = {
  host: 'pointer-events-none fixed top-0 left-0 z-(--hn-z-overlay)',
  settling: 'hn-transition',
  lift: 'hn-transition origin-top-left rounded-lg bg-surface opacity-85',
  lifted: 'rotate-1 scale-102 opacity-100 shadow-lg',
}

interface Drag {
  grip: HTMLElement
  pointer: number
  x: number
  y: number
  items: HTMLElement[]
  from: number
  target: number
  started: boolean
  rects: DOMRect[]
  grid: boolean
  gap: number
  top: number
  container: HTMLElement
  preview: DragPreview | null
}

export function useSortableList(
  body: Readonly<Ref<ComponentPublicInstance | HTMLElement | null>>,
  options: {
    attribute: string
    enabled: MaybeRefOrGetter<boolean>
    ids: MaybeRefOrGetter<number[]>
    arrange: (ids: number[]) => void
  },
) {
  let drag: Drag | null = null

  function move(from: number, to: number) {
    const next = [...toValue(options.ids)]
    const [moved] = next.splice(from, 1)
    if (moved === undefined || to < 0 || to > next.length) return
    next.splice(to, 0, moved)
    options.arrange(next)
  }

  function step(id: number, delta: -1 | 1) {
    const from = toValue(options.ids).indexOf(id)
    if (from < 0 || from + delta < 0 || from + delta >= toValue(options.ids).length) return
    move(from, from + delta)
    void nextTick(() =>
      document.querySelector<HTMLElement>(`[${options.attribute}="${id}"] [data-drag]`)?.focus(),
    )
  }

  function shift(state: Drag, target: number) {
    state.target = target
    const height = (state.rects[state.from]?.height ?? 0) + state.gap
    state.items.forEach((element, index) => {
      if (index === state.from) return
      if (state.grid) {
        const slot =
          state.from < target
            ? index > state.from && index <= target
              ? index - 1
              : index
            : index >= target && index < state.from
              ? index + 1
              : index
        const a = state.rects[index]!
        const b = state.rects[slot]!
        element.style.transform =
          slot === index ? '' : `translate3d(${b.left - a.left}px, ${b.top - a.top}px, 0)`
        return
      }
      element.style.transform =
        state.from < target && index > state.from && index <= target
          ? `translate3d(0, ${-height}px, 0)`
          : state.from > target && index >= target && index < state.from
            ? `translate3d(0, ${height}px, 0)`
            : ''
    })
  }

  function targetOf(state: Drag, x: number, y: number) {
    if (state.grid) {
      let best = state.from
      let distance = Number.POSITIVE_INFINITY
      state.rects.forEach((rect, index) => {
        const d = Math.hypot(x - (rect.left + rect.width / 2), y - (rect.top + rect.height / 2))
        if (d < distance) {
          distance = d
          best = index
        }
      })
      return best
    }
    return state.rects.filter(
      (rect, index) => index !== state.from && y > rect.top + rect.height / 2,
    ).length
  }

  function landing(state: Drag) {
    const from = state.rects[state.from]!
    const to = state.rects[state.target]!
    const scrolled = state.container.getBoundingClientRect().top - state.top
    if (state.grid) return { left: to.left, top: to.top + scrolled }
    const top =
      state.target > state.from
        ? to.bottom - from.height
        : state.target < state.from
          ? to.top
          : from.top
    return { left: from.left, top: top + scrolled }
  }

  function begin(state: Drag, event: PointerEvent) {
    const source = state.items[state.from]!
    state.rects = state.items.map(element => element.getBoundingClientRect())
    state.grid = state.rects.some(
      (rect, index) => index > 0 && Math.abs(rect.top - state.rects[index - 1]!.top) < 1,
    )
    const current = state.rects[state.from]!
    const next = state.rects[state.from + 1]
    const previous = state.rects[state.from - 1]
    state.gap = next ? next.top - current.bottom : previous ? current.top - previous.bottom : 0
    state.top = state.container.getBoundingClientRect().top
    state.preview = createDragPreview(source, event.clientX, event.clientY, {
      classes: PREVIEW,
      styles: false,
    })
    source.style.visibility = 'hidden'
    for (const element of state.items) element.style.transition = SHIFT
    document.documentElement.style.cursor = 'grabbing'
    state.started = true
  }

  function reset(state: Drag) {
    for (const element of state.items) {
      element.style.transition = 'none'
      element.style.transform = ''
      element.style.visibility = ''
    }
    requestAnimationFrame(() => {
      for (const element of state.items) element.style.transition = ''
    })
    document.documentElement.style.cursor = ''
    state.preview?.destroy()
    if (drag === state) drag = null
  }

  function detach() {
    if (drag?.grip.hasPointerCapture(drag.pointer)) drag.grip.releasePointerCapture(drag.pointer)
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
    window.removeEventListener('pointercancel', onCancel)
    window.removeEventListener('keydown', onKey)
  }

  function onMove(event: PointerEvent) {
    const state = drag
    if (!state) return
    if (!state.started) {
      if (Math.hypot(event.clientX - state.x, event.clientY - state.y) < START_PX) return
      begin(state, event)
    }
    state.preview?.moveTo(event.clientX, event.clientY)
    const scrolled = state.container.getBoundingClientRect().top - state.top
    const target = targetOf(state, event.clientX, event.clientY - scrolled)
    if (target !== state.target) shift(state, target)
  }

  async function settle(state: Drag, apply: boolean) {
    const box = landing(state)
    await state.preview?.settleTo(box.left, box.top)
    if (apply && state.target !== state.from) {
      move(state.from, state.target)
      await nextTick()
    }
    reset(state)
  }

  function onUp() {
    const state = drag
    detach()
    if (!state) return
    if (!state.started) {
      drag = null
      return
    }
    void settle(state, true)
  }

  function onCancel() {
    const state = drag
    detach()
    if (!state) return
    if (!state.started) {
      drag = null
      return
    }
    shift(state, state.from)
    void settle(state, false)
  }

  function onKey(event: KeyboardEvent) {
    if (event.key !== 'Escape') return
    event.preventDefault()
    onCancel()
  }

  useEventListener(
    () => unrefElement(body),
    'pointerdown',
    (event: PointerEvent) => {
      const container = unrefElement(body) as HTMLElement | null | undefined
      if (!container || drag || event.button !== 0 || !toValue(options.enabled)) return
      const grip = (event.target as Element | null)?.closest<HTMLElement>('[data-drag]')
      const item = grip?.closest<HTMLElement>(`[${options.attribute}]`)
      if (!grip || !item || item.parentElement !== container || grip.matches(':disabled')) return
      const items = Array.from(
        container.querySelectorAll<HTMLElement>(`:scope > [${options.attribute}]`),
      )
      const from = items.indexOf(item)
      if (from < 0) return
      event.preventDefault()
      grip.setPointerCapture(event.pointerId)
      drag = {
        grip,
        pointer: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        items,
        from,
        target: from,
        started: false,
        rects: [],
        grid: false,
        gap: 0,
        top: 0,
        container,
        preview: null,
      }
      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerup', onUp)
      window.addEventListener('pointercancel', onCancel)
      window.addEventListener('keydown', onKey)
    },
  )

  onBeforeUnmount(() => {
    const state = drag
    detach()
    if (state) reset(state)
  })

  return { step }
}
