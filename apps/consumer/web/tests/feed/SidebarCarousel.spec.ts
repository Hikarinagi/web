import { flushPromises, mount, renderToString } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Carousel from '../../app/components/feed/sidebar/carousel/Carousel.vue'
import Frame from '../../app/components/feed/sidebar/carousel/Frame.vue'
import type { PromoFill } from '../../app/features/promotion/placement'
import type { FeedSidebarData } from '../../server/features/feed/sidebar'

type CarouselData = NonNullable<FeedSidebarData['carousel']>

const request = vi.fn(() => Promise.resolve())

class FakeResizeObserver {
  constructor(private callback: ResizeObserverCallback) {}
  observe(target: Element) {
    this.callback(
      [{ target, contentRect: { width: 360, height: 202 } } as ResizeObserverEntry],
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

function item(id: number) {
  return {
    id,
    title: `站内内容${id}`,
    description: `站内简介${id}`,
    link: `/topics/${id}`,
    open_in_new: false,
    image: { id, src: `item-${id}.webp`, width: 1920, height: 1080, thumb_hash: null },
  } as CarouselData['items'][number]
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
      action_label: null,
      link: 'https://example.com/?aff=1',
      direct_link: false,
      open_in_new: true,
      galgame_id: null,
      duration_seconds: null,
      assets: {
        wide: wide
          ? { id: creative, src: `wide-${creative}.webp`, width: 1920, height: 1080 }
          : null,
      },
    },
  } as unknown as PromoFill
}

function carousel(
  items: CarouselData['items'],
  fills: PromoFill[],
  token: string | null = null,
): CarouselData {
  return {
    autoplay: false,
    interval: 5000,
    show_arrows: true,
    show_dots: true,
    items,
    token,
    fills,
  }
}

const stubs = {
  NuxtLink: { props: ['to'], template: '<a :href="to"><slot /></a>' },
  HikariImage: { template: '<img />' },
  FeedSidebarCarouselFrame: Frame,
}

function mountCarousel(data: CarouselData) {
  return mount(Carousel, {
    props: { carousel: data },
    global: { stubs },
    attachTo: document.body,
  })
}

async function settle() {
  await flushPromises()
  vi.advanceTimersByTime(1000)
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

describe('FeedSidebarCarousel', () => {
  it('leaves no timer behind when the server renders it', async () => {
    const start = vi.spyOn(globalThis, 'setInterval')
    const html = await renderToString(Carousel, {
      props: { carousel: { ...carousel([item(1), item(2)], []), autoplay: true } },
      global: { stubs },
    })

    expect(html).toContain('/topics/1')
    expect(start).not.toHaveBeenCalled()
  })

  it('turns by itself in the browser and stops once it is gone', async () => {
    const start = vi.spyOn(globalThis, 'setInterval')
    const stop = vi.spyOn(globalThis, 'clearInterval')
    const wrapper = mountCarousel({ ...carousel([item(1), item(2)], []), autoplay: true })
    await flushPromises()

    expect(start).toHaveBeenCalledTimes(1)
    expect(start).toHaveBeenCalledWith(expect.any(Function), 5000)
    wrapper.unmount()
    expect(stop).toHaveBeenCalledWith(start.mock.results[0]!.value)
  })

  it('opens on the ad, marks it and sends its link through the click redirect', () => {
    const ad = 'a'.repeat(22)
    const wrapper = mountCarousel(carousel([item(1), item(2)], [fill(ad, 40)]))

    expect(wrapper.attributes('data-promo-slot')).toBe('FEED_CAROUSEL')
    const links = wrapper.findAll('a')
    expect(links.map(link => link.attributes('href'))).toEqual([
      `/promotions/click?token=${ad}&creative=40`,
      '/topics/1',
      '/topics/2',
    ])
    expect(links[0]!.text()).toContain('新作发售')
    expect(links[0]!.text()).toContain('广告')
    expect(links[0]!.attributes('rel')).toBe('sponsored noopener')
    expect(wrapper.findAll('button[aria-label^="第 "]')).toHaveLength(3)
  })

  it('leaves the staff frames unmarked and linked as they are', () => {
    const wrapper = mountCarousel(carousel([item(1), item(2)], [fill('b'.repeat(22), 41)]))

    for (const link of wrapper.findAll('a').slice(1)) {
      expect(link.text()).not.toContain('广告')
      expect(link.attributes('rel')).toBeUndefined()
    }
  })

  it('counts the ad while it is the current frame and never the staff frames', async () => {
    const ad = 'c'.repeat(22)
    mountCarousel(carousel([item(1), item(2)], [fill(ad, 42)]))

    await settle()
    expect(reported()).toEqual([{ token: ad, type: 'IMPRESSION' }])
  })

  it('carries no slot marker and reports nothing without an ad', async () => {
    const wrapper = mountCarousel(carousel([item(1), item(2)], []))

    expect(wrapper.attributes('data-promo-slot')).toBeUndefined()
    expect(wrapper.text()).not.toContain('广告')
    expect(wrapper.findAll('a')).toHaveLength(2)
    await settle()
    expect(request).not.toHaveBeenCalled()
  })

  it('shows the ad on its own when staff set no frame', async () => {
    const ad = 'd'.repeat(22)
    const wrapper = mountCarousel(carousel([], [fill(ad, 43)]))

    expect(wrapper.attributes('data-promo-slot')).toBe('FEED_CAROUSEL')
    expect(wrapper.findAll('a')).toHaveLength(1)
    expect(wrapper.text()).toContain('广告')
    await settle()
    expect(reported()).toEqual([{ token: ad, type: 'IMPRESSION' }])
  })

  it('reports the place of the slot with the ad on the first frame', async () => {
    const ad = 'g'.repeat(22)
    const spot = 's'.repeat(22)
    mountCarousel(carousel([item(1), item(2)], [fill(ad, 46)], spot))

    await settle()
    expect(reported()).toEqual([
      { token: ad, type: 'IMPRESSION' },
      { token: spot, type: 'IMPRESSION' },
    ])
  })

  it('reports the place of the slot with the first staff frame when no ad takes it', async () => {
    const spot = 't'.repeat(22)
    const wrapper = mountCarousel(carousel([item(1), item(2)], [], spot))

    expect(wrapper.attributes('data-promo-slot')).toBeUndefined()
    await settle()
    expect(reported()).toEqual([{ token: spot, type: 'IMPRESSION' }])
  })

  it('drops a fill whose creative has no wide image', async () => {
    const wrapper = mountCarousel(carousel([item(1)], [fill('e'.repeat(22), 44, false)]))

    expect(wrapper.attributes('data-promo-slot')).toBeUndefined()
    expect(wrapper.findAll('a').map(link => link.attributes('href'))).toEqual(['/topics/1'])
    await settle()
    expect(request).not.toHaveBeenCalled()
  })
})

describe('FeedSidebarCarouselFrame', () => {
  it('counts an ad frame only once it becomes the current one', async () => {
    const ad = 'f'.repeat(22)
    const wrapper = mount(Frame, {
      props: { frame: fill(ad, 45), active: false, dots: true },
      global: { stubs },
      attachTo: document.body,
    })

    await settle()
    expect(request).not.toHaveBeenCalled()

    await wrapper.setProps({ active: true })
    await settle()
    expect(reported()).toEqual([{ token: ad, type: 'IMPRESSION' }])
  })
})
