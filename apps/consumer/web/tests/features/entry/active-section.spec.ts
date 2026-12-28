import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick, ref } from 'vue'
import { useActiveSection } from '../../../app/features/entry/useActiveSection'

const MARGIN = 144
const VIEW = 900
const offsets: Record<string, number> = { intro: 776, cast: 1032, reviews: 1368, credits: 3679 }

let y = 0
let height = 6000
let wrapper: ReturnType<typeof mount>
const ids = ref<string[]>([])
const into = vi.fn()

const Host = defineComponent({
  setup(_, { expose }) {
    expose(useActiveSection(ids))
    return () => null
  },
})

const vm = () => wrapper.vm as unknown as { active: string; go: (id: string) => void }

async function scrollTo(value: number) {
  y = value
  window.dispatchEvent(new Event('scroll'))
  await nextTick()
  return vm().active
}

beforeEach(() => {
  vi.useFakeTimers()
  y = 0
  height = 6000
  into.mockReset()
  ids.value = ['intro', 'cast', 'reviews', 'credits']
  document.body.innerHTML = ids.value
    .map(id => `<h2 id="${id}" style="scroll-margin-top: ${MARGIN}px"></h2>`)
    .join('')
  Element.prototype.getBoundingClientRect = function (this: Element) {
    return { top: (offsets[this.id] ?? 0) - y } as DOMRect
  }
  Element.prototype.scrollIntoView = into
  const root = document.documentElement
  Object.defineProperty(root, 'scrollTop', { configurable: true, get: () => y })
  Object.defineProperty(root, 'clientHeight', { configurable: true, get: () => VIEW })
  Object.defineProperty(root, 'scrollHeight', { configurable: true, get: () => height })
  wrapper = mount(Host)
})
afterEach(() => {
  wrapper.unmount()
  vi.useRealTimers()
})

describe('useActiveSection', () => {
  it('starts with the first section and keeps it until the next one is reached', async () => {
    expect(vm().active).toBe('intro')
    expect(await scrollTo(700)).toBe('intro')
    expect(await scrollTo(1032 - MARGIN)).toBe('cast')
  })

  it('marks the same section at the same place whichever way the page is scrolled', async () => {
    const places = [640, 880, 1000, 1230, 2000, 3540]
    const down: string[] = []
    for (const place of places) down.push(await scrollTo(place))
    const up: string[] = []
    for (const place of [...places].reverse()) up.unshift(await scrollTo(place))
    expect(up).toEqual(down)
    expect(down).toEqual(['intro', 'cast', 'cast', 'reviews', 'reviews', 'credits'])
  })

  it('goes straight to the section asked for, without marking the ones passed on the way', async () => {
    vm().go('credits')
    expect(into).toHaveBeenCalledOnce()
    expect(vm().active).toBe('credits')
    for (const place of [900, 1300, 2400, 3535]) expect(await scrollTo(place)).toBe('credits')
    window.dispatchEvent(new Event('scrollend'))
    expect(await scrollTo(1300)).toBe('reviews')
  })

  it('follows the reader again as soon as they take over the scrolling', async () => {
    vm().go('credits')
    await scrollTo(900)
    window.dispatchEvent(new Event('wheel'))
    expect(await scrollTo(1000)).toBe('cast')
  })

  it('marks the last section at the end of the page even when its head cannot reach the top', async () => {
    height = 4200
    expect(await scrollTo(3290)).toBe('reviews')
    expect(await scrollTo(3300)).toBe('credits')
  })

  it('reads again when a section joins the page', async () => {
    ids.value = ['intro', 'credits']
    await scrollTo(1400)
    expect(vm().active).toBe('intro')
    ids.value = ['intro', 'reviews', 'credits']
    await nextTick()
    expect(vm().active).toBe('reviews')
  })
})
