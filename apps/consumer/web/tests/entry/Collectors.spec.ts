import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ref, type Ref } from 'vue'
import Collectors from '../../app/components/entry/collectors/Collectors.vue'
import LocaleMessage from '../../app/components/locale/Message.vue'
import { displayName } from '../../app/utils/user'
import type { CollectorSummary } from '../../app/features/entry/collectors'
import { i18n } from '../stubs/i18n'

const request = vi.fn()
const states = new Map<string, Ref<unknown>>()
let reveal: () => void = () => {}

class FakeIntersectionObserver {
  constructor(callback: IntersectionObserverCallback) {
    reveal = () => callback([{ isIntersecting: true } as IntersectionObserverEntry], this as never)
  }
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return []
  }
}

const person = (id: number) => ({
  user: { id, name: `user${id}`, nickname: `用户${id}` },
  collection: { id: id * 10, name: '默认收藏夹', is_default: true },
  collected_at: '2026-12-01T00:00:00.000Z',
})
const folder = (id: number) => ({
  id: id * 10,
  name: `夹${id}`,
  item_count: 3,
  owner: { id, name: `user${id}`, nickname: `用户${id}` },
  covers: [],
  collected_at: '2026-12-01T00:00:00.000Z',
})

async function render(summary: object, me: number | null = null) {
  request.mockResolvedValue(summary as CollectorSummary)
  Object.assign(globalThis, { useAuthStore: () => ({ user: me ? { id: me } : null }) })
  const wrapper = mount(Collectors, {
    props: { resource: 'galgames', workId: 5 },
    global: {
      plugins: [i18n],
      components: { LocaleMessage },
      stubs: {
        Avatar: true,
        AvatarStack: true,
        EntrySectionHead: {
          props: ['title', 'count'],
          template: '<header>{{ title }} {{ count }}<slot name="actions" /></header>',
        },
        EntryCollectorsFolder: { props: ['folder'], template: '<b>{{ folder.name }}</b>' },
        EntryCollectorsPeople: { props: ['open'], template: '<i v-if="open">名单</i>' },
      },
    },
  })
  await flushPromises()
  reveal()
  await flushPromises()
  return wrapper
}

beforeEach(() => {
  request.mockReset()
  states.clear()
  Object.assign(globalThis, {
    IntersectionObserver: FakeIntersectionObserver,
    hikariRequest: request,
    displayName,
    useState: (key: string, init: () => unknown) => {
      if (!states.has(key)) states.set(key, ref(init()))
      return states.get(key)
    },
  })
})

describe('EntryCollectors', () => {
  it('shows nothing where nobody holds the work in public', async () => {
    const wrapper = await render({ total: 0, folders: [], people: [] })
    expect(wrapper.text()).toBe('')
  })

  it('names the only collector and links to the collection', async () => {
    const wrapper = await render({ total: 1, folders: [], people: [person(3)] })
    expect(wrapper.text()).toContain('用户3 收藏了这部作品')
    expect(wrapper.text()).not.toContain('查看全部')
    expect(wrapper.find('a').attributes('href')).toBe('/space/3/favorites/30')
  })

  it('lists named collections first and sums up the rest', async () => {
    const wrapper = await render({
      total: 9,
      folders: [folder(1), folder(2)],
      people: [person(3), person(4)],
    })
    expect(wrapper.findAll('b').map(node => node.text())).toEqual(['夹1', '夹2'])
    expect(wrapper.text()).toContain('用户3 和另外 6 人也收藏了这部作品')
    const all = wrapper.findAll('button').find(node => node.text() === '查看全部')!
    await all.trigger('click')
    expect(wrapper.find('i').exists()).toBe(true)
  })

  it('addresses the viewer as 你 and reads again once a favorite is saved', async () => {
    const wrapper = await render({ total: 5, folders: [], people: [person(7), person(3)] }, 7)
    expect(wrapper.text()).toContain('你 和另外 4 人收藏了这部作品')
    request.mockResolvedValue({ total: 0, folders: [], people: [] })
    states.get('fav:saved:galgame:5')!.value = 1
    await flushPromises()
    expect(wrapper.text()).toBe('')
  })

  it('stays silent when the request fails', async () => {
    request.mockRejectedValue(new Error('down'))
    const wrapper = mount(Collectors, {
      props: { resource: 'mangas', workId: 5 },
      global: { plugins: [i18n], components: { LocaleMessage } },
    })
    await flushPromises()
    reveal()
    await flushPromises()
    expect(request).toHaveBeenCalledOnce()
    expect(wrapper.text()).toBe('')
  })
})
