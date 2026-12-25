import { flushPromises, mount, renderToString } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ref, type Ref } from 'vue'
import Collectors from '../../app/components/entry/collectors/Collectors.vue'
import LocaleMessage from '../../app/components/locale/Message.vue'
import { displayName } from '../../app/utils/user'
import type { CollectorSummary } from '../../app/features/entry/collectors'
import { i18n } from '../stubs/i18n'

const request = vi.fn()
const states = new Map<string, Ref<unknown>>()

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

const options = (initial: object | null) => ({
  props: { resource: 'galgames' as const, workId: 5, initial: initial as CollectorSummary | null },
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

function render(initial: object | null, me: number | null = null) {
  Object.assign(globalThis, { useAuthStore: () => ({ user: me ? { id: me } : null }) })
  return mount(Collectors, options(initial))
}

beforeEach(() => {
  request.mockReset()
  states.clear()
  Object.assign(globalThis, {
    hikariRequest: request,
    displayName,
    useAuthStore: () => ({ user: null }),
    useState: (key: string, init: () => unknown) => {
      if (!states.has(key)) states.set(key, ref(init()))
      return states.get(key)
    },
  })
})

describe('EntryCollectors', () => {
  it('is part of the page the server sends, with no request of its own', async () => {
    const html = await renderToString(
      Collectors,
      options({ total: 2, folders: [folder(1)], people: [person(3)] }),
    )
    expect(html).toContain('夹1')
    expect(html).toContain('用户3 也收藏了这部作品')
    render({ total: 1, folders: [], people: [person(3)] })
    await flushPromises()
    expect(request).not.toHaveBeenCalled()
  })

  it('shows nothing where nobody holds the work in public, or where it could not be read', () => {
    expect(render({ total: 0, folders: [], people: [] }).text()).toBe('')
    expect(render(null).text()).toBe('')
  })

  it('names the only collector and links to the collection', () => {
    const wrapper = render({ total: 1, folders: [], people: [person(3)] })
    expect(wrapper.text()).toContain('用户3 收藏了这部作品')
    expect(wrapper.text()).not.toContain('查看全部')
    expect(wrapper.find('a').attributes('href')).toBe('/space/3/favorites/30')
  })

  it('gives one collection the whole row and two a half each', () => {
    const grid = (folders: object[]) =>
      render({ total: folders.length, folders, people: [] }).find('b').element.parentElement!
        .className
    expect(grid([folder(1)])).not.toContain('grid')
    expect(grid([folder(1), folder(2)])).toContain('sm:grid-cols-2')
  })

  it('lists named collections first and sums up the rest', async () => {
    const wrapper = render({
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
    const wrapper = render({ total: 5, folders: [], people: [person(7), person(3)] }, 7)
    expect(wrapper.text()).toContain('你 和另外 4 人收藏了这部作品')
    request.mockResolvedValue({ total: 0, folders: [], people: [] })
    states.get('fav:saved:galgame:5')!.value = 1
    await flushPromises()
    expect(request).toHaveBeenCalledOnce()
    expect(wrapper.text()).toBe('')
  })

  it('keeps what it shows when reading again fails', async () => {
    const wrapper = render({ total: 1, folders: [], people: [person(3)] })
    request.mockRejectedValue(new Error('down'))
    states.get('fav:saved:galgame:5')!.value = 1
    await flushPromises()
    expect(wrapper.text()).toContain('用户3 收藏了这部作品')
  })

  it('follows the page when its data is read again', async () => {
    const wrapper = render({ total: 1, folders: [], people: [person(3)] })
    await wrapper.setProps({ initial: { total: 1, folders: [], people: [person(4)] } as never })
    expect(wrapper.text()).toContain('用户4 收藏了这部作品')
  })
})
