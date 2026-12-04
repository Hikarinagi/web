import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { useSortableList } from '~/features/wiki/composables/useSortableList'

const ROW = 32
const GAP = 8

function render(initial: number[], enabled = true) {
  const ids = ref(initial)
  const arrange = vi.fn((next: number[]) => (ids.value = next))
  let step!: ReturnType<typeof useSortableList>['step']
  const wrapper = mount(
    defineComponent({
      setup() {
        const body = ref<HTMLElement | null>(null)
        step = useSortableList(body, {
          attribute: 'data-row',
          enabled,
          ids: () => ids.value,
          arrange,
        }).step
        return () =>
          h(
            'div',
            { ref: body },
            ids.value.map(id =>
              h('div', { key: id, 'data-row': id }, [h('button', { 'data-drag': '' }, String(id))]),
            ),
          )
      },
    }),
    { attachTo: document.body },
  )
  const rows = () => wrapper.findAll<HTMLElement>('[data-row]').map(row => row.element)
  const lay = () => {
    wrapper.element.getBoundingClientRect = () => new DOMRect(0, 0, 200, 400)
    rows().forEach((row, index) => {
      row.getBoundingClientRect = () => new DOMRect(0, index * (ROW + GAP), 200, ROW)
    })
  }
  lay()
  const grip = (id: number) => wrapper.get<HTMLElement>(`[data-row="${id}"] [data-drag]`).element
  const order = () => rows().map(row => Number(row.dataset.row))
  return { wrapper, arrange, step: (id: number, delta: -1 | 1) => step(id, delta), grip, order }
}

const centre = (index: number) => index * (ROW + GAP) + ROW / 2

function press(target: HTMLElement, y: number) {
  target.dispatchEvent(
    new PointerEvent('pointerdown', {
      bubbles: true,
      button: 0,
      pointerId: 1,
      clientX: 20,
      clientY: y,
    }),
  )
}

function moveTo(y: number) {
  window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, clientX: 20, clientY: y }))
}

function release(y: number) {
  window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, clientX: 20, clientY: y }))
}

async function drag(target: HTMLElement, from: number, to: number) {
  press(target, from)
  moveTo(from + 2)
  moveTo(to)
  release(to)
  await vi.advanceTimersByTimeAsync(1000)
}

describe('useSortableList', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    document.body.innerHTML = ''
  })

  it('moves a dragged row past the rows it is dropped beyond and hands over the new order', async () => {
    const { wrapper, arrange, grip, order } = render([1, 2, 3])
    await nextTick()

    await drag(grip(1), centre(0), centre(2) + 4)
    expect(arrange).toHaveBeenCalledTimes(1)
    expect(arrange).toHaveBeenLastCalledWith([2, 3, 1])
    expect(order()).toEqual([2, 3, 1])

    await drag(grip(1), centre(2), centre(0) - 4)
    expect(arrange).toHaveBeenLastCalledWith([1, 2, 3])
    wrapper.unmount()
  })

  it('leaves the order alone when a drag ends where it began or the grip is only clicked', async () => {
    const { wrapper, arrange, grip } = render([1, 2, 3])
    await nextTick()

    await drag(grip(2), centre(1), centre(1) + 4)
    press(grip(2), centre(1))
    release(centre(1))
    await vi.advanceTimersByTimeAsync(1000)
    expect(arrange).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('cancels a drag on Escape, putting the row back without reordering', async () => {
    const { wrapper, arrange, grip, order } = render([1, 2, 3])
    await nextTick()

    press(grip(1), centre(0))
    moveTo(centre(0) + 2)
    moveTo(centre(2) + 4)
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }))
    release(centre(2) + 4)
    await vi.advanceTimersByTimeAsync(1000)

    expect(arrange).not.toHaveBeenCalled()
    expect(order()).toEqual([1, 2, 3])
    expect(wrapper.get<HTMLElement>('[data-row="1"]').element.style.visibility).toBe('')
    wrapper.unmount()
  })

  it('does not drag while it is disabled', async () => {
    const { wrapper, arrange, grip } = render([1, 2, 3], false)
    await nextTick()

    await drag(grip(1), centre(0), centre(2) + 4)
    expect(arrange).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('steps a row one place up or down, keeps it at the ends of the list, and keeps focus on its grip', async () => {
    const { wrapper, arrange, step, grip, order } = render([1, 2, 3])
    await nextTick()

    step(2, -1)
    await nextTick()
    await nextTick()
    expect(arrange).toHaveBeenLastCalledWith([2, 1, 3])
    expect(order()).toEqual([2, 1, 3])
    expect(document.activeElement).toBe(grip(2))

    step(3, 1)
    step(2, -1)
    expect(arrange).toHaveBeenCalledTimes(1)

    step(1, 1)
    expect(arrange).toHaveBeenLastCalledWith([2, 3, 1])
    wrapper.unmount()
  })
})
