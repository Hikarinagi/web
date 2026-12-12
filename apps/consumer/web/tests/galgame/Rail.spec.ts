import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Rail from '../../app/components/galgame/Rail.vue'
import RailCard from '../../app/components/promotion/rail/Card.vue'
import type { PromoFill } from '../../app/features/promotion/placement'

const request = vi.fn(() => Promise.resolve())

class FakeResizeObserver {
  constructor(private callback: ResizeObserverCallback) {}
  observe(target: Element) {
    this.callback(
      [{ target, contentRect: { width: 320, height: 180 } } as ResizeObserverEntry],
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

function fill(token: string, creative: number, wide = true) {
  return {
    token,
    labeled: true,
    dismissible: true,
    creative: {
      id: creative,
      title: '新作发售',
      description: '限时特典',
      link: '/events/new',
      direct_link: false,
      open_in_new: false,
      assets: {
        wide: wide
          ? {
              id: creative,
              src: `wide-${creative}.webp`,
              width: 1920,
              height: 1080,
              thumb_hash: null,
            }
          : null,
      },
    },
  } as unknown as PromoFill
}

function mountRail(fills: PromoFill[], token: string | null = null) {
  return mount(Rail, {
    props: {
      galgameId: 1,
      rating: {} as never,
      downloads: 0,
      placement: { slot: 'GALGAME_DETAIL_RAIL', token, fills },
    },
    global: {
      stubs: {
        NuxtLink: { props: ['to'], template: '<a :href="to"><slot /></a>' },
        HikariImage: { template: '<img />' },
        EntryRatingCard: { template: '<div />' },
        GalgameResources: { template: '<div />' },
        PromotionRailCard: RailCard,
      },
    },
    attachTo: document.body,
  })
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('hikariRequest', request)
  vi.stubGlobal('ResizeObserver', FakeResizeObserver)
  vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver)
  request.mockClear()
})

afterEach(() => {
  vi.runOnlyPendingTimers()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('GalgameRail', () => {
  it('shows the first fill of the slot as a card and counts its impression', async () => {
    const wrapper = mountRail([fill('a'.repeat(22), 1), fill('b'.repeat(22), 2)])

    const card = wrapper.get('[data-promo-slot="GALGAME_DETAIL_RAIL"]')
    expect(card.text()).toContain('新作发售')
    expect(card.text()).toContain('广告')
    expect(card.get('a').attributes('href')).toBe('/events/new')
    expect(wrapper.findAll('img')).toHaveLength(1)

    await flushPromises()
    vi.advanceTimersByTime(1000)
    expect(reported()).toEqual([{ token: 'a'.repeat(22), type: 'IMPRESSION' }])
  })

  it('shows nothing when the slot has no fill', async () => {
    const wrapper = mountRail([])

    expect(wrapper.find('[data-promo-slot]').exists()).toBe(false)
    await flushPromises()
    vi.advanceTimersByTime(1000)
    expect(request).not.toHaveBeenCalled()
  })

  it('shows and counts nothing when the creative has no wide image', async () => {
    const wrapper = mountRail([fill('c'.repeat(22), 3, false)])

    expect(wrapper.find('[data-promo-slot]').exists()).toBe(false)
    expect(wrapper.find('a').exists()).toBe(false)
    await flushPromises()
    vi.advanceTimersByTime(1000)
    expect(request).not.toHaveBeenCalled()
  })

  it('reports the place of the slot through the card when an ad takes it', async () => {
    mountRail([fill('e'.repeat(22), 5)], 's'.repeat(22))

    await flushPromises()
    vi.advanceTimersByTime(1000)
    expect(reported()).toEqual([
      { token: 'e'.repeat(22), type: 'IMPRESSION' },
      { token: 's'.repeat(22), type: 'IMPRESSION' },
    ])
  })

  it('reports the place of the slot through the rail when no ad takes it', async () => {
    const wrapper = mountRail([], 't'.repeat(22))

    expect(wrapper.find('[data-promo-slot]').exists()).toBe(false)
    await flushPromises()
    vi.advanceTimersByTime(1000)
    expect(reported()).toEqual([{ token: 't'.repeat(22), type: 'IMPRESSION' }])
  })

  it('takes the card away once the viewer closes it and reports the dismissal', async () => {
    const wrapper = mountRail([fill('d'.repeat(22), 4)])

    await wrapper.get('button').trigger('click')

    expect(wrapper.find('[data-promo-slot]').exists()).toBe(false)
    expect(reported()).toContainEqual({ token: 'd'.repeat(22), type: 'DISMISS' })
  })
})
