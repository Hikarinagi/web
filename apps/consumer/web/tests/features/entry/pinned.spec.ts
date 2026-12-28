import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { usePinned } from '../../../app/features/entry/usePinned'

const HEADER = 64
const HEIGHT = 57
const LINE = HEADER + HEIGHT

let top = 736
let wrapper: ReturnType<typeof mount>

const Host = defineComponent({
  setup(_, { expose }) {
    const edge = ref<HTMLElement>()
    const bar = ref<HTMLElement>()
    const ready = ref(true)
    const pinned = usePinned(edge, bar)
    expose({ pinned, ready })
    return () => h('div', { ref: edge }, ready.value ? [h('nav', { ref: bar })] : [])
  },
})

const vm = () => wrapper.vm as unknown as { pinned: boolean; ready: boolean }

async function scrollTo(value: number) {
  top = value
  window.dispatchEvent(new Event('scroll'))
  await nextTick()
  await nextTick()
  return vm().pinned
}

beforeEach(() => {
  top = 736
  Element.prototype.getBoundingClientRect = function () {
    return { top, bottom: top, left: 0, right: 0, width: 0, height: 0, x: 0, y: top } as DOMRect
  }
  Object.defineProperty(HTMLElement.prototype, 'offsetTop', {
    configurable: true,
    get: () => HEADER,
  })
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
    configurable: true,
    get: () => HEIGHT,
  })
  wrapper = mount(Host)
})
afterEach(() => wrapper.unmount())

describe('usePinned', () => {
  it('shows the bar once the edge has gone under the place of the bar', async () => {
    expect(vm().pinned).toBe(false)
    expect(await scrollTo(LINE + 1)).toBe(false)
    expect(await scrollTo(LINE)).toBe(true)
  })

  it('does not flicker while the page is moved back and forth around the line', async () => {
    await scrollTo(LINE - 2)
    for (const at of [LINE + 10, LINE - 2, LINE + 30, LINE - 2])
      expect(await scrollTo(at)).toBe(true)
  })

  it('hides the bar when the page is scrolled well back, and waits for the line again', async () => {
    await scrollTo(LINE - 200)
    expect(await scrollTo(LINE + 60)).toBe(false)
    expect(await scrollTo(LINE + 20)).toBe(false)
    expect(await scrollTo(LINE)).toBe(true)
  })

  it('shows the bar at once when it is mounted on a page already scrolled down', async () => {
    vm().ready = false
    await nextTick()
    await scrollTo(-900)
    expect(vm().pinned).toBe(false)
    vm().ready = true
    await nextTick()
    await nextTick()
    expect(vm().pinned).toBe(true)
  })
})
