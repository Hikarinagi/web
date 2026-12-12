import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Feed from '../../app/components/landing/Feed.vue'
import Banner from '../../app/components/promotion/Banner.vue'
import type { PromoFill } from '../../app/features/promotion/placement'

const request = vi.fn(() => Promise.resolve())
let observed: Element[] = []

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
  return request.mock.calls.flatMap(
    call =>
      (call as unknown as [string, { body: { events: { token: string; type: string }[] } }])[1].body
        .events,
  )
}

function items(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    origin_title: `Game ${index + 1}`,
    trans_title: null,
    covers: [],
    maker: null,
    reason: { kind: 'HOT', ref: null },
  })) as never[]
}

function fill(token: string, creative: number) {
  return {
    token,
    labeled: true,
    dismissible: true,
    creative: {
      id: creative,
      title: null,
      link: 'https://example.com/',
      direct_link: false,
      open_in_new: true,
      assets: {
        banner: { id: creative, src: `banner-${creative}.webp`, width: 1920, height: 320 },
      },
    },
  } as unknown as PromoFill
}

function mountFeed(count: number, token: string | null, fills: PromoFill[]) {
  return mount(Feed, {
    props: {
      path: '/api/v3/landing/galgames/feed',
      initial: { items: items(count), cursor: null },
      kind: 'galgame',
      banners: { slot: 'GALGAME_LANDING_FEED', token, fills },
    },
    global: {
      stubs: {
        NuxtLink: { props: ['to'], template: '<a :href="to"><slot /></a>' },
        HikariImage: { template: '<img />' },
        BrowseWorkCard: { props: ['to'], template: '<a :href="to" data-card />' },
        PromotionBanner: Banner,
        StreamTail: { template: '<div />' },
      },
      directives: { tooltip: {} },
    },
    attachTo: document.body,
  })
}

async function settle() {
  await flushPromises()
  vi.advanceTimersByTime(1000)
}

function preview(token: string | null) {
  vi.stubGlobal('usePromoPreview', () => ref(token))
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('hikariRequest', request)
  vi.stubGlobal('ResizeObserver', FakeResizeObserver)
  vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver)
  preview(null)
  request.mockClear()
  observed = []
})

afterEach(() => {
  vi.runOnlyPendingTimers()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('LandingFeed', () => {
  it('reports the place of the slot through the first banner when an ad takes it', async () => {
    const ad = 'a'.repeat(22)
    const spot = 's'.repeat(22)
    const wrapper = mountFeed(48, spot, [fill(ad, 1)])

    expect(wrapper.findAll('[data-promo-slot="GALGAME_LANDING_FEED"]')).toHaveLength(1)
    await settle()
    expect(reported()).toEqual([
      { token: ad, type: 'IMPRESSION' },
      { token: spot, type: 'IMPRESSION' },
    ])
  })

  it('reports the place of the slot through the work before it when no ad takes it', async () => {
    const spot = 't'.repeat(22)
    const wrapper = mountFeed(50, spot, [])

    expect(wrapper.find('[data-promo-slot]').exists()).toBe(false)
    await settle()
    expect(reported()).toEqual([{ token: spot, type: 'IMPRESSION' }])
    expect(observed.map(node => node.getAttribute('href'))).toEqual(['/galgames/48'])
  })

  it('reports the place when the feed ends right at it, with nothing after it', async () => {
    const spot = 'v'.repeat(22)
    mountFeed(48, spot, [])

    await settle()
    expect(observed.map(node => node.getAttribute('href'))).toEqual(['/galgames/48'])
    expect(reported()).toEqual([{ token: spot, type: 'IMPRESSION' }])
  })

  it('reports nothing while the feed has not reached the place of the first banner', async () => {
    mountFeed(47, 'u'.repeat(22), [])

    await settle()
    expect(observed).toEqual([])
    expect(request).not.toHaveBeenCalled()
  })

  it('reports nothing for the slot in a preview, which carries no slot token', async () => {
    preview('p'.repeat(22))
    mountFeed(30, null, [])

    await settle()
    expect(request).not.toHaveBeenCalled()
  })
})
