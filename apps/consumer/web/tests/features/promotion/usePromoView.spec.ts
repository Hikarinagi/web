import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref, type Ref } from 'vue'
import { usePromoView } from '../../../app/features/promotion/composables/usePromoView'

const request = vi.fn(() => Promise.resolve())
let sights: { see: (ratio: number) => void; thresholds: number[] }[] = []
let boxes: { size: (width: number, height: number) => void }[] = []
let observed: unknown[] = []

class FakeIntersectionObserver {
  constructor(callback: IntersectionObserverCallback, options: IntersectionObserverInit) {
    sights.push({
      thresholds: options.threshold as number[],
      see: ratio =>
        callback(
          [{ isIntersecting: ratio > 0, intersectionRatio: ratio } as IntersectionObserverEntry],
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

async function view(token: string, options: { large?: boolean; active?: Ref<boolean> } = {}) {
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
})
