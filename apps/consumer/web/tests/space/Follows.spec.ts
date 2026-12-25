import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import Follows from '../../app/components/space/tabs/Follows.vue'
import EntityRow from '../../app/components/space/tabs/follows/EntityRow.vue'
import UserRow from '../../app/components/space/tabs/follows/UserRow.vue'
import { readSpaceRouteQuery, spaceTabBffPath } from '../../app/features/space/route'
import { i18n } from '../stubs/i18n'

const replace = vi.fn()
const page = (items: object[], number = 1) => ({
  items,
  meta: {
    page: number,
    page_size: 12,
    total_items: items.length,
    item_count: items.length,
    total_pages: 1,
  },
})
const entity = (id: number, release: object | null = null) => ({
  id,
  name: `名${id}`,
  chinese_name: null,
  followed_at: '2026-12-01T00:00:00.000Z',
  release,
})
const release = (over: object = {}) => ({
  kind: 'LIGHT_NOVEL_VOLUME',
  id: 9,
  work_id: 4,
  title: '某书',
  number: '3',
  released_on: '2027-02-25',
  precision: 'DAY',
  upcoming: true,
  codes: ['AUTHOR'],
  cover: null,
  ...over,
})

function render(isSelf: boolean, query: Record<string, string> = {}) {
  Object.assign(globalThis, {
    hikariRequest: vi.fn(),
    useRoute: () => ({ query }),
    useRouter: () => ({ replace }),
  })
  return mount(Follows, {
    props: {
      userId: 1,
      isSelf,
      followingCount: 2,
      followerCount: 3,
      following: page([{ id: 7, name: 'user7' }]),
      followers: page([]),
      producers: isSelf ? page([entity(1), entity(2)]) : null,
      people: isSelf ? page([], 2) : null,
    } as never,
    global: {
      plugins: [i18n],
      stubs: {
        Chip: { template: '<button @click="$emit(\'update:selected\', true)"><slot /></button>' },
        SpaceTabsFollowsUserRow: { props: ['user'], template: '<i>{{ user.name }}</i>' },
        SpaceTabsFollowsEntityRow: {
          props: ['entity', 'kind'],
          template: '<b>{{ kind }} {{ entity.name }}</b>',
        },
        SpaceEmptyState: { props: ['text'], template: '<p>{{ text }}</p>' },
        LoadingOverlay: true,
        Paginator: true,
      },
    },
  })
}

beforeEach(() => replace.mockReset())

describe('SpaceTabsFollows', () => {
  it('keeps the producers and people of others out of sight', () => {
    const wrapper = render(false, { list: 'producers' })
    expect(wrapper.findAll('button').map(node => node.text())).toEqual(['关注 2', '粉丝 3'])
    expect(wrapper.find('i').text()).toBe('user7')
  })

  it('opens the list the address names', () => {
    const wrapper = render(true, { list: 'producers' })
    expect(wrapper.findAll('button').map(node => node.text())).toEqual([
      '用户 2',
      '厂商 2',
      '人物 0',
      '粉丝 3',
    ])
    expect(wrapper.findAll('b').map(node => node.text())).toEqual(['producer 名1', 'producer 名2'])
  })

  it('writes the chosen list and the page it stands on to the address', async () => {
    const wrapper = render(true, { tab: 'follows', list: 'producers', page: '4' })
    await wrapper.findAll('button')[2].trigger('click')
    expect(replace).toHaveBeenLastCalledWith({ query: { tab: 'follows', list: 'people', page: 2 } })
    expect(wrapper.find('p').text()).toContain('还没有关注人物')
    await wrapper.findAll('button')[0].trigger('click')
    expect(replace).toHaveBeenLastCalledWith({
      query: { tab: 'follows', list: undefined, page: undefined },
    })
  })
})

describe('space route', () => {
  it('carries the list only on the follows tab and ignores an unknown one', () => {
    expect(spaceTabBffPath(1, readSpaceRouteQuery({ tab: 'follows', list: 'people' }))).toBe(
      '/api/pages/space/1/tab?tab=follows&list=people',
    )
    expect(spaceTabBffPath(1, readSpaceRouteQuery({ tab: 'follows', list: 'x' }))).toBe(
      '/api/pages/space/1/tab?tab=follows',
    )
    expect(spaceTabBffPath(1, readSpaceRouteQuery({ tab: 'rates', list: 'people' }))).toBe(
      '/api/pages/space/1/tab?tab=rates',
    )
  })
})

describe('SpaceTabsFollowsUserRow', () => {
  const row = (item: object, reader: object | null = { id: 1 }) => {
    Object.assign(globalThis, { useAuthStore: () => ({ user: reader }) })
    return mount(UserRow, {
      props: { user: item } as never,
      global: {
        plugins: [i18n],
        stubs: {
          Avatar: true,
          CommunityFollowButton: {
            props: ['userId', 'initialFollowing'],
            template: '<b>{{ userId }} {{ initialFollowing }}</b>',
          },
        },
      },
    })
  }

  it('starts the button from whether the reader follows the person', () => {
    expect(row({ id: 7, name: 'user7', is_following: true }).find('b').text()).toBe('7 true')
    expect(row({ id: 8, name: 'user8', is_following: false }, null).find('b').text()).toBe(
      '8 false',
    )
  })

  it('offers nobody to follow themselves', () => {
    expect(row({ id: 1, name: 'user1', is_following: false }).find('b').exists()).toBe(false)
  })
})

describe('SpaceTabsFollowsEntityRow', () => {
  const row = (kind: 'person' | 'producer', item: object) =>
    mount(EntityRow, {
      props: { kind, entity: item } as never,
      global: { plugins: [i18n], stubs: { HikariImage: true, EntityFollowButton: true } },
    })

  it('links the person and the volume, with the date and what they do on it', async () => {
    const wrapper = row('person', entity(5, release()))
    await flushPromises()
    expect(wrapper.findAll('a').map(node => node.attributes('href'))).toEqual([
      '/people/5',
      '/light-novel-volumes/9',
    ])
    expect(wrapper.text()).toContain('第 3 卷')
    expect(wrapper.text()).toContain('2027 年 2 月 25 日发售')
    expect(wrapper.text()).toContain('作者')
  })

  it('says no more of the date than is known, and leaves out the role of a producer', () => {
    const wrapper = row('producer', entity(5, release({ precision: 'YEAR', codes: ['PUBLISHER'] })))
    expect(wrapper.text()).toContain('2027 年发售')
    expect(wrapper.text()).not.toContain('出版')
  })

  it('says so when no dated work is known', () => {
    expect(row('producer', entity(5)).text()).toContain('站内还没有登记发售日期的作品')
  })
})
