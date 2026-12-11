import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ApiData } from '@hikarinagi/api-contract/v3'
import Hero from '../../app/components/landing/galgame/hero/Hero.vue'
import Slide from '../../app/components/landing/galgame/hero/Slide.vue'
import Custom from '../../app/components/landing/galgame/hero/slide/Custom.vue'
import Work from '../../app/components/landing/galgame/hero/slide/Work.vue'
import Tabs from '../../app/components/landing/galgame/hero/Tabs.vue'

type Slide = ApiData<'/api/v3/landing/galgames', 'get'>['slides'][number]
type SlideWork = NonNullable<Slide['work']>
type SlidePromotion = NonNullable<Slide['promotion']>

const logo = { language: null, light: 'ORIGINAL', dark: 'INVERTED', media: { src: 'logo.webp' } }

function work(id: number, date: string, extra: Partial<SlideWork> = {}) {
  return {
    id,
    origin_title: `作品${id}`,
    trans_title: `中文${id}`,
    covers: [{ votes: 0, media: { src: `cover-${id}.webp`, width: 600, height: 800 } }],
    nsfw: false,
    release_date: `${date}T00:00:00.000Z`,
    release_date_precision: 'DAY',
    producers: [],
    maker: 'sprite',
    platforms: ['WIN'],
    language: 'ja',
    logos: [logo],
    price: '8800',
    genre: '恋爱ADV',
    ...extra,
  } as unknown as SlideWork
}

function slide(id: number, extra: Partial<Slide> = {}) {
  return {
    id,
    duration_seconds: null,
    banner: { id: id * 10, src: `banner-${id}.webp`, width: 1920, height: 1080, thumb_hash: null },
    wall: [],
    description: '简介',
    work: work(id, '2026-11-26'),
    title: null,
    logo: null,
    action_label: null,
    link: null,
    open_in_new: false,
    partner: null,
    promotion: null,
    ...extra,
  } as Slide
}

function promotion(token: string, creative: number, extra: Partial<SlidePromotion> = {}) {
  return {
    token,
    labeled: true,
    dismissible: false,
    creative: { id: creative, direct_link: false },
    ...extra,
  } as SlidePromotion
}

const request = vi.fn(() => Promise.resolve())

class FakeResizeObserver {
  constructor(private callback: ResizeObserverCallback) {}
  observe(target: Element) {
    this.callback(
      [{ target, contentRect: { width: 1280, height: 720 } } as ResizeObserverEntry],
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

const stubs = {
  NuxtLink: { props: ['to'], template: '<a :href="to"><slot /></a>' },
  HikariImage: { template: '<img />' },
  DlsiteLogo: { template: '<svg data-dlsite />' },
  LandingGalgameHeroMark: { template: '<span />' },
  LandingGalgameHeroSlide: Slide,
  LandingGalgameHeroSlideWork: Work,
  LandingGalgameHeroSlideCustom: Custom,
  LandingGalgameHeroTabs: Tabs,
  LandingGalgameHeroWall: { template: '<div />' },
  LandingPickRing: { template: '<svg />' },
  ScrollRail: { template: '<div><slot /></div>' },
}
const directives = { tooltip: {} }

function mountWork(date: string, extra: Partial<SlideWork> = {}) {
  return mount(Work, {
    props: {
      item: work(1, date, extra),
      description: '简介',
      today: '2026-11-22',
      link: { to: '/galgames/1' },
    },
    global: { stubs, directives },
  })
}

function mountSlide(item: Slide) {
  return mount(Slide, {
    props: { item, today: '2026-11-22', active: true },
    global: { stubs, directives },
    attachTo: document.body,
  })
}

describe('LandingGalgameHeroSlideWork', () => {
  it('counts the days to the release and drops the count once it is out', () => {
    expect(mountWork('2026-11-26').text()).toContain('还有 4 天')
    expect(mountWork('2026-11-22').text()).toContain('今天发售')
    expect(mountWork('2026-11-13').text()).not.toContain('还有')
  })

  it('lists the brand, release date and platforms below the logo, with nothing above it', () => {
    const wrapper = mountWork('2026-11-26')
    const text = wrapper.text()
    expect(text).toContain('sprite')
    expect(text).toContain('11 月 26 日发售')
    expect(text.indexOf('中文1')).toBeLessThan(text.indexOf('sprite'))
    expect(wrapper.get('h3').classes()).toContain('sr-only')
  })

  it('writes the title out on the theme where the logo is hidden', () => {
    const wrapper = mountWork('2026-11-26', { logos: [{ ...logo, dark: 'HIDDEN' }] } as never)
    expect(wrapper.get('h3').classes()).toEqual(
      expect.arrayContaining(['sr-only', 'dark:not-sr-only']),
    )
    expect(wrapper.text()).toContain('作品1')
  })
})

describe('LandingGalgameHeroSlide', () => {
  it('shows a custom ad with its title, text and button, marks it and counts it', async () => {
    const wrapper = mountSlide(
      slide(2, {
        work: null,
        title: '夏日活动',
        description: '八月一日开始',
        link: '/events/summer',
        promotion: promotion('t'.repeat(22), 2),
      }),
    )
    const text = wrapper.text()
    expect(text).toContain('夏日活动')
    expect(text).toContain('八月一日开始')
    expect(text).toContain('了解详情')
    expect(text).toContain('广告')
    expect(wrapper.get('a[href="/events/summer"]').attributes('rel')).toBe('sponsored')

    await flushPromises()
    vi.advanceTimersByTime(1000)
    expect(reported()).toContainEqual({ token: 't'.repeat(22), type: 'IMPRESSION' })
  })

  it('leaves the mark off an ad the creative does not ask to label', () => {
    const wrapper = mountSlide(
      slide(3, { promotion: promotion('u'.repeat(22), 3, { labeled: false }) }),
    )
    expect(wrapper.text()).not.toContain('广告')
  })

  it('sends an outside ad link through the click redirect', () => {
    const wrapper = mountSlide(
      slide(4, {
        work: null,
        title: '新作',
        link: 'https://example.com/?aff=1',
        open_in_new: true,
        promotion: promotion('v'.repeat(22), 40),
      }),
    )
    expect(
      wrapper.find(`a[href="/promotions/click?token=${'v'.repeat(22)}&creative=40"]`).exists(),
    ).toBe(true)
  })

  it('leaves a slide set by staff unmarked, uncounted and linked as it is', async () => {
    const wrapper = mountSlide(slide(1))
    expect(wrapper.text()).not.toContain('广告')
    expect(wrapper.get('a[href="/galgames/1"]').attributes('rel')).toBeUndefined()

    await flushPromises()
    vi.advanceTimersByTime(1000)
    expect(request).not.toHaveBeenCalled()
  })

  it('shows the partner mark on a DLsite slide without marking it as an ad', () => {
    const wrapper = mountSlide(
      slide(5, { work: null, title: '联合活动', link: '/events/dlsite', partner: 'DLSITE' }),
    )
    expect(wrapper.find('[aria-label="Hikarinagi × DLsite"]').exists()).toBe(true)
    expect(wrapper.find('[data-dlsite]').exists()).toBe(true)
    expect(wrapper.text()).not.toContain('广告')
  })
})

describe('LandingGalgameHero', () => {
  it('keeps an ad that shares its number with a staff slide, marking and counting only the ad', async () => {
    const ad = 'w'.repeat(22)
    const wrapper = mount(Hero, {
      props: {
        items: [
          slide(2, {
            work: null,
            title: '首发',
            link: '/events/first',
            promotion: promotion(ad, 2),
          }),
          slide(2),
          slide(1),
        ],
        today: '2026-11-22',
      },
      global: { stubs, directives },
      attachTo: document.body,
    })

    const slides = wrapper.findAll('article')
    expect(slides).toHaveLength(3)
    expect(wrapper.findAll('[data-stage-item]')).toHaveLength(3)
    expect(slides.filter(item => item.text().includes('广告'))).toHaveLength(1)
    expect(wrapper.find('a[href="/events/first"]').exists()).toBe(true)
    expect(wrapper.findAll('a[href="/galgames/1"]').length).toBeGreaterThan(0)
    expect(wrapper.findAll('a[href="/galgames/2"]').length).toBeGreaterThan(0)

    await flushPromises()
    vi.advanceTimersByTime(1000)
    expect(reported().map(event => event.token)).toEqual([ad])
  })
})

describe('LandingGalgameHeroTabs', () => {
  it('switches to the slide whose banner is clicked', async () => {
    const wrapper = mount(Tabs, {
      props: {
        items: [slide(1), slide(2, { work: null, title: '活动' })],
        selected: 0,
        cycling: false,
        paused: false,
      },
      global: { stubs, directives },
    })
    await wrapper.findAll('button')[1]!.trigger('click')
    expect(wrapper.emitted('select')).toEqual([[1]])
  })

  it('tells an ad apart from a staff slide with the same number', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const items = [slide(2, { promotion: promotion('x'.repeat(22), 2) }), slide(2), slide(1)]
    const wrapper = mount(Tabs, {
      props: { items, selected: 0, cycling: false, paused: false },
      global: { stubs, directives },
    })
    await wrapper.setProps({ items: [...items].reverse() })
    expect(warn.mock.calls.some(call => String(call[0]).includes('Duplicate keys'))).toBe(false)
    expect(wrapper.findAll('button')).toHaveLength(3)
    warn.mockRestore()
  })
})
