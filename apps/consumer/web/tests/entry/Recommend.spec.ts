import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Recommend from '../../app/components/entry/Recommend.vue'
import Banner from '../../app/components/promotion/Banner.vue'

let pages: { items: { id: number }[]; next_cursor: number | null }[] = []
let placement: { slot: string; token: string | null; fills: unknown[] } | null = null
let observed: Element[] = []
const request = vi.fn((path: string) => {
  if (path === '/api/v3/promotions/placements') return Promise.resolve([placement])
  if (path.endsWith('/recommendations')) return Promise.resolve(pages.shift())
  return Promise.resolve()
})

class FakeResizeObserver {
  constructor(private callback: ResizeObserverCallback) {}
  observe(target: Element) {
    observed.push(target)
    this.callback(
      [{ target, contentRect: { width: 960, height: 160 } } as ResizeObserverEntry],
      this as unknown as ResizeObserver,
    )
  }
  unobserve() {}
  disconnect() {}
}

class FakeIntersectionObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return []
  }
}

function reported() {
  return request.mock.calls
    .filter(call => call[0] === '/api/v3/promotions/events')
    .flatMap(
      call =>
        (call as unknown as [string, { body: { events: { token: string; type: string }[] } }])[1]
          .body.events,
    )
}

function batch(from: number, to: number, next_cursor: number | null) {
  return {
    items: Array.from({ length: to - from + 1 }, (_, index) => ({ id: from + index })),
    next_cursor,
  }
}

function fill(token: string) {
  return {
    token,
    labeled: true,
    dismissible: true,
    creative: {
      id: 1,
      title: null,
      link: 'https://example.com/',
      direct_link: false,
      open_in_new: true,
      assets: { banner: { id: 1, src: 'banner-1.webp', width: 1920, height: 320 } },
    },
  }
}

async function mountRecommend() {
  const wrapper = mount(Recommend, {
    props: {
      kind: 'galgame',
      resource: 'galgames',
      workId: 900,
      exclude: [],
      ratio: '3/4',
      titleOf: (item: { id: number }) => `Game ${item.id}`,
      subOf: () => '',
      coverOf: () => undefined,
    },
    global: {
      stubs: {
        NuxtLink: { props: ['to'], template: '<a :href="to"><slot /></a>' },
        HikariImage: { template: '<img />' },
        BrowseWorkCard: { props: ['to'], template: '<a :href="to" data-card />' },
        PromotionBanner: Banner,
        EntrySectionHead: { template: '<div />' },
        StreamTail: { name: 'StreamTail', emits: ['load'], template: '<div />' },
      },
      directives: { tooltip: {} },
    },
    attachTo: document.body,
  })
  await flushPromises()
  return wrapper
}

async function more(wrapper: Awaited<ReturnType<typeof mountRecommend>>) {
  wrapper.findComponent({ name: 'StreamTail' }).vm.$emit('load')
  await flushPromises()
}

beforeEach(() => {
  const states = new Map<string, unknown>()
  vi.useFakeTimers()
  vi.stubGlobal('hikariRequest', request)
  vi.stubGlobal('ResizeObserver', FakeResizeObserver)
  vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver)
  vi.stubGlobal('usePromoPreview', () => ref(null))
  vi.stubGlobal('useState', (key: string, init: () => unknown) => {
    if (!states.has(key)) states.set(key, ref(init()))
    return states.get(key)
  })
  request.mockClear()
  observed = []
})

afterEach(() => {
  vi.runOnlyPendingTimers()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('EntryRecommend', () => {
  it('reports the place of the slot through the last work before it, even when nothing follows', async () => {
    pages = [batch(1, 3, 1), batch(4, 6, null)]
    placement = { slot: 'GALGAME_DETAIL_FEED', token: 's'.repeat(22), fills: [] }
    const wrapper = await mountRecommend()

    vi.advanceTimersByTime(1000)
    expect(reported()).toEqual([])

    await more(wrapper)
    vi.advanceTimersByTime(1000)
    expect(observed.map(node => node.getAttribute('href'))).toEqual(['/galgames/6'])
    expect(reported()).toEqual([{ token: 's'.repeat(22), type: 'IMPRESSION' }])
  })

  it('asks for the ads of a first visit with the visitor id its recommendations use', async () => {
    localStorage.clear()
    pages = [batch(1, 3, null)]
    placement = { slot: 'GALGAME_DETAIL_FEED', token: 's'.repeat(22), fills: [] }
    await mountRecommend()

    const query = (path: string) =>
      (
        request.mock.calls.find(call => call[0] === path) as unknown as [
          string,
          { query: { visitor?: string } },
        ]
      )[1].query
    const { visitor } = query('/api/v3/galgames/{id}/recommendations')
    expect(visitor).toMatch(/^[0-9a-f-]{36}$/)
    expect(query('/api/v3/promotions/placements').visitor).toBe(visitor)
  })

  it('reports the place of the slot through the first banner when an ad takes it', async () => {
    pages = [batch(1, 3, 1), batch(4, 6, null)]
    placement = {
      slot: 'GALGAME_DETAIL_FEED',
      token: 't'.repeat(22),
      fills: [fill('a'.repeat(22))],
    }
    const wrapper = await mountRecommend()
    await more(wrapper)

    expect(wrapper.findAll('[data-promo-slot="GALGAME_DETAIL_FEED"]')).toHaveLength(1)
    vi.advanceTimersByTime(1000)
    expect(reported()).toEqual([
      { token: 'a'.repeat(22), type: 'IMPRESSION' },
      { token: 't'.repeat(22), type: 'IMPRESSION' },
    ])
  })
})
