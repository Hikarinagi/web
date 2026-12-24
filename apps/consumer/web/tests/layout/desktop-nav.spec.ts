import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import HeaderDesktopNav from '../../app/components/layout/HeaderDesktopNav.vue'
import { HEADER_NAV_ITEMS } from '../../app/config/site'

vi.mock('~/features/promotion/composables/usePromoView', () => ({ usePromoView: () => undefined }))

const navigate = vi.fn()
const execute = vi.fn()
const route = { path: '/galgames/browse', fullPath: '/galgames/browse', query: {} }

const Panel = defineComponent({
  name: 'LayoutNavPanel',
  props: { item: { type: Object, required: true } },
  setup: props => () => h('a', { href: props.item.to, 'data-panel': props.item.to }, 'first'),
})
const Pass = defineComponent({
  setup:
    (_, { slots }) =>
    () =>
      slots.default?.(),
})

function render(cards: unknown = {}) {
  vi.stubGlobal('useHikariApiData', () => ({ data: ref(cards), execute }))
  return mount(HeaderDesktopNav, {
    attachTo: document.body,
    props: { fills: [], token: null },
    global: {
      components: { LayoutNavPanel: Panel, LayoutHeaderNavBadge: Pass, PromotionNavItem: Pass },
    },
  })
}

type Nav = ReturnType<typeof render>
const section = (nav: Nav, to: string) => nav.get(`[data-navigation-menu-trigger][href="${to}"]`)
const opened = (nav: Nav) =>
  nav
    .findAll('[data-navigation-menu-trigger]')
    .filter(node => node.attributes('aria-expanded') === 'true')
    .map(node => node.attributes('href'))
const point = (nav: Nav, to: string, type: string, pointerType = 'mouse') =>
  section(nav, to).element.dispatchEvent(
    new PointerEvent(type, { pointerType, bubbles: type !== 'pointerenter', cancelable: true }),
  )
const settle = async (ms: number) => {
  await vi.advanceTimersByTimeAsync(ms)
  await flushPromises()
}
const hover = async (nav: Nav, to: string) => {
  point(nav, to, 'pointerenter')
  point(nav, to, 'pointermove')
  await settle(250)
}

describe('the sections of the header', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubGlobal('useHeaderNav', () => ref(HEADER_NAV_ITEMS))
    vi.stubGlobal('useAuthStore', () => ({ user: null }))
    vi.stubGlobal('useRoute', () => route)
    vi.stubGlobal('useRouter', () => ({ currentRoute: ref(route) }))
    vi.stubGlobal('navigateTo', navigate)
    navigate.mockReset()
    execute.mockReset()
  })

  afterEach(() => {
    document.body.innerHTML = ''
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('are links to their own page, and say which one the reader is in', () => {
    const nav = render()
    expect(nav.findAll('[data-navigation-menu-trigger]').map(node => node.element.tagName)).toEqual(
      ['A', 'A', 'A'],
    )
    expect(section(nav, '/galgames').attributes('aria-current')).toBe('true')
    expect(section(nav, '/mangas').attributes('aria-current')).toBeUndefined()
    nav.unmount()
  })

  it('open their panel under the mouse and leave a passing one closed', async () => {
    const nav = render()
    point(nav, '/mangas', 'pointerenter')
    point(nav, '/mangas', 'pointermove')
    await settle(80)
    point(nav, '/mangas', 'pointerleave')
    await settle(600)
    expect(opened(nav)).toEqual([])

    await hover(nav, '/mangas')
    expect(opened(nav)).toEqual(['/mangas'])
    nav.unmount()
  })

  it('go to their page on a click, close, and stay closed until the mouse has left', async () => {
    const nav = render()
    await hover(nav, '/light-novels')
    point(nav, '/light-novels', 'click')
    await settle(50)
    expect(navigate).toHaveBeenCalledWith('/light-novels')
    expect(opened(nav)).toEqual([])

    point(nav, '/light-novels', 'pointermove')
    await settle(600)
    expect(opened(nav)).toEqual([])

    point(nav, '/light-novels', 'pointerleave')
    await settle(600)
    await hover(nav, '/light-novels')
    expect(opened(nav)).toEqual(['/light-novels'])
    nav.unmount()
  })

  it('open on a tap instead of leaving the page', async () => {
    const nav = render()
    point(nav, '/mangas', 'click', 'touch')
    await settle(50)
    expect(opened(nav)).toEqual(['/mangas'])
    expect(navigate).not.toHaveBeenCalled()
    nav.unmount()
  })

  it('open from the keyboard with the arrow and the space bar', async () => {
    for (const key of ['ArrowDown', ' ']) {
      const nav = render()
      await section(nav, '/galgames').trigger('keydown', { key })
      await settle(50)
      expect(opened(nav)).toEqual(['/galgames'])
      nav.unmount()
    }
  })

  it('wait for the cards, but not past a second, and give up when the mouse leaves first', async () => {
    execute.mockReturnValue(new Promise(() => {}))
    const nav = render(null)
    await hover(nav, '/galgames')
    expect(opened(nav)).toEqual([])
    await settle(1000)
    expect(opened(nav)).toEqual(['/galgames'])
    nav.unmount()

    let arrive = () => {}
    execute.mockReturnValue(
      new Promise<void>(done => {
        arrive = done
      }),
    )
    const left = render(null)
    await hover(left, '/mangas')
    point(left, '/mangas', 'pointerleave')
    await settle(50)
    arrive()
    await settle(50)
    expect(opened(left)).toEqual([])
    await settle(2000)
    expect(opened(left)).toEqual([])
    left.unmount()
  })
})
