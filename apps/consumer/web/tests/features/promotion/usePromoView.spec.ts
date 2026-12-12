import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref, type Ref } from 'vue'
import { usePromoView } from '../../../app/features/promotion/composables/usePromoView'

const request = vi.fn(() => Promise.resolve())
let sights: {
  see: (ratio: number, rect?: { top: number; bottom: number }) => void
  thresholds: number[]
}[] = []
let boxes: { size: (width: number, height: number) => void }[] = []
let observed: unknown[] = []

class FakeIntersectionObserver {
  constructor(callback: IntersectionObserverCallback, options: IntersectionObserverInit) {
    sights.push({
      thresholds: options.threshold as number[],
      see: (ratio, rect = { top: 0, bottom: 0 }) =>
        callback(
          [
            {
              isIntersecting: ratio > 0,
              intersectionRatio: ratio,
              boundingClientRect: rect as DOMRectReadOnly,
              rootBounds: { top: 0, bottom: 800 } as DOMRectReadOnly,
            } as IntersectionObserverEntry,
          ],
          this as unknown as IntersectionObserver,
        ),
    })
  }
  observe(node: unknown) {
    observed.push(node)
  }
  disconnect() {}
}

class FakeResizeObserver {
  constructor(callback: ResizeObserverCallback) {
    boxes.push({
      size: (width, height) =>
        callback(
          [{ contentRect: { width, height } } as ResizeObserverEntry],
          this as unknown as ResizeObserver,
        ),
    })
  }
  observe() {}
  disconnect() {}
}

function events() {
  return request.mock.calls.flatMap(
    call =>
      (call as unknown as [string, { body: { events: { token: string; type: string }[] } }])[1].body
        .events,
  )
}

async function view(
  token: string | string[],
  options: { large?: boolean; active?: Ref<boolean>; edge?: 'top' | 'bottom' } = {},
) {
  mount(
    defineComponent({
      setup() {
        const root = ref<HTMLElement>()
        usePromoView(root, token, options)
        return () => h('div', { ref: root })
      },
    }),
    { attachTo: document.body },
  )
  await nextTick()
  await nextTick()
  return { sight: sights.at(-1)!, box: boxes.at(-1)! }
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('hikariRequest', request)
  vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver)
  vi.stubGlobal('ResizeObserver', FakeResizeObserver)
  request.mockClear()
  sights = []
  boxes = []
  observed = []
})

afterEach(() => {
  vi.runOnlyPendingTimers()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('usePromoView', () => {
  it('counts an impression once the creative is rendered, not while it takes no space', async () => {
    const { box } = await view('a'.repeat(22))
    box.size(0, 0)
    await vi.advanceTimersByTimeAsync(1500)
    expect(events()).toEqual([])

    box.size(320, 53)
    await vi.advanceTimersByTimeAsync(1500)
    expect(events()).toEqual([{ token: 'a'.repeat(22), type: 'IMPRESSION' }])
  })

  it('counts a viewable impression after half the area stays in view for one second', async () => {
    const { sight, box } = await view('b'.repeat(22))
    expect(sight.thresholds).toEqual([0.5])
    box.size(320, 53)

    sight.see(0.6)
    await vi.advanceTimersByTimeAsync(900)
    sight.see(0.2)
    await vi.advanceTimersByTimeAsync(2000)
    expect(events().map(event => event.type)).toEqual(['IMPRESSION'])

    sight.see(0.5)
    await vi.advanceTimersByTimeAsync(1000)
    await vi.advanceTimersByTimeAsync(1000)
    expect(events().map(event => event.type)).toEqual(['IMPRESSION', 'VIEWABLE'])
  })

  it('watches the element after the anchor when the target is a component with several roots', async () => {
    const holder = document.createElement('div')
    const anchor = document.createTextNode('')
    const link = document.createElement('a')
    holder.append(anchor, link)
    document.body.append(holder)
    mount(
      defineComponent({
        setup() {
          usePromoView(ref(anchor) as never, 'e'.repeat(22))
          return () => h('div')
        },
      }),
    )
    await nextTick()
    await nextTick()

    expect(observed).toEqual([link])
  })

  it('asks for less than a third of a large format', async () => {
    expect((await view('c'.repeat(22), { large: true })).sight.thresholds).toEqual([0.3])
  })

  it('counts nothing for a slide until it is the one on show', async () => {
    const active = ref(false)
    const { sight, box } = await view('d'.repeat(22), { active })
    box.size(960, 540)
    sight.see(1)
    await vi.advanceTimersByTimeAsync(3000)
    expect(events()).toEqual([])

    active.value = true
    await vi.advanceTimersByTimeAsync(2000)
    expect(events().map(event => event.type)).toEqual(['IMPRESSION', 'VIEWABLE'])
  })

  it('reports every token of the element, an ad and the place of its slot alike', async () => {
    const { sight, box } = await view(['f'.repeat(22), 'g'.repeat(22)])
    box.size(320, 53)
    sight.see(1)
    await vi.advanceTimersByTimeAsync(2000)

    expect(events()).toEqual([
      { token: 'f'.repeat(22), type: 'IMPRESSION' },
      { token: 'g'.repeat(22), type: 'IMPRESSION' },
      { token: 'f'.repeat(22), type: 'VIEWABLE' },
      { token: 'g'.repeat(22), type: 'VIEWABLE' },
    ])
  })
})

describe('usePromoView on the place of a slot', () => {
  it('counts a marker without height once it has width, and nothing while it is hidden', async () => {
    const { box, sight } = await view('h'.repeat(22), { edge: 'top' })
    expect(sight.thresholds).toEqual([0, 1])
    box.size(0, 0)
    await vi.advanceTimersByTimeAsync(1500)
    expect(events()).toEqual([])

    box.size(320, 0)
    await vi.advanceTimersByTimeAsync(1500)
    expect(events()).toEqual([{ token: 'h'.repeat(22), type: 'IMPRESSION' }])
  })

  it('counts it as seen once its edge stays in view for one second', async () => {
    const { sight, box } = await view('i'.repeat(22), { edge: 'top' })
    box.size(320, 0)

    sight.see(1, { top: 400, bottom: 400 })
    await vi.advanceTimersByTimeAsync(900)
    sight.see(0, { top: 900, bottom: 900 })
    await vi.advanceTimersByTimeAsync(2000)
    expect(events().map(event => event.type)).toEqual(['IMPRESSION'])

    sight.see(1, { top: 300, bottom: 300 })
    await vi.advanceTimersByTimeAsync(1000)
    await vi.advanceTimersByTimeAsync(1000)
    expect(events().map(event => event.type)).toEqual(['IMPRESSION', 'VIEWABLE'])
  })

  it('watches the edge of a neighbour, not the part of it that is in view', async () => {
    const top = await view('j'.repeat(22), { edge: 'top' })
    top.box.size(180, 300)
    top.sight.see(0.4, { top: -180, bottom: 120 })
    await vi.advanceTimersByTimeAsync(2000)
    expect(events().map(event => event.type)).toEqual(['IMPRESSION'])

    top.sight.see(1, { top: 100, bottom: 400 })
    await vi.advanceTimersByTimeAsync(2000)
    expect(events().map(event => event.type)).toEqual(['IMPRESSION', 'VIEWABLE'])

    const bottom = await view('k'.repeat(22), { edge: 'bottom' })
    bottom.box.size(240, 500)
    bottom.sight.see(0.6, { top: 500, bottom: 1000 })
    await vi.advanceTimersByTimeAsync(2000)
    expect(events().filter(event => event.token === 'k'.repeat(22))).toEqual([
      { token: 'k'.repeat(22), type: 'IMPRESSION' },
    ])
  })

  it('waits for the page to be visible before it counts the second', async () => {
    const state = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    const { sight, box } = await view('l'.repeat(22), { edge: 'top' })
    box.size(320, 0)
    sight.see(1, { top: 200, bottom: 200 })
    await vi.advanceTimersByTimeAsync(3000)
    expect(events().map(event => event.type)).toEqual(['IMPRESSION'])

    state.mockReturnValue('visible')
    document.dispatchEvent(new Event('visibilitychange'))
    await vi.advanceTimersByTimeAsync(2000)
    expect(events().map(event => event.type)).toEqual(['IMPRESSION', 'VIEWABLE'])
    state.mockRestore()
  })
})
