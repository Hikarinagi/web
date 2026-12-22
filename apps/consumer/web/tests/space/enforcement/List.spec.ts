import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h, ref, shallowRef } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import List from '../../../app/components/space/setting/enforcement/List.vue'
import type { EnforcementPageData } from '../../../server/api/pages/setting/enforcement.get'

function pageOf(
  ids: number[],
  state: { state: 'active' | 'ended'; kind: string | null } = { state: 'active', kind: null },
): EnforcementPageData {
  return {
    list: {
      items: ids.map(id => ({
        id,
        action: 'VOID',
        target_type: 'comment',
        target_id: String(id),
        target_title: null,
        target_work: null,
        cover: null,
        link: null,
        reasons: [],
        created_at: '2026-12-01T00:00:00.000Z',
        expires_at: null,
        revoked_at: null,
        active: true,
        appealable: true,
        appeal: null,
      })),
      meta: {
        page: 1,
        page_size: 20,
        total_items: ids.length,
        item_count: ids.length,
        total_pages: ids.length ? 1 : 0,
      },
    },
    summary: { active: 3, ended: 12, account: null },
    state: { page: 1, page_size: 20, ...state },
  } as unknown as EnforcementPageData
}

const Item = defineComponent({
  name: 'SpaceSettingEnforcementItem',
  props: { item: Object, userId: Number, banned: Boolean },
  emits: ['appeal'],
  setup: props => () => h('article', { 'data-id': (props.item as { id: number }).id }),
})

const Account = defineComponent({
  name: 'SpaceSettingEnforcementAccount',
  props: { item: Object, banned: Boolean },
  emits: ['appeal'],
  setup: () => () => h('aside'),
})

const AppealDialog = defineComponent({
  name: 'SpaceSettingEnforcementAppealDialog',
  props: { open: Boolean, enforcementId: Number },
  emits: ['update:open', 'submitted'],
  setup: () => () => h('div'),
})

describe('SpaceSettingEnforcementList', () => {
  const data = shallowRef<EnforcementPageData | null>(null)
  const execute = vi.fn(() => Promise.resolve())
  const navigate = vi.fn()

  beforeEach(() => {
    data.value = null
    execute.mockClear()
    navigate.mockClear()
    vi.stubGlobal('useRoute', () => ({ query: {}, fullPath: '/setting/enforcement' }))
    vi.stubGlobal('useNuxtApp', () => ({ callHook: () => Promise.resolve() }))
    vi.stubGlobal('useHikariApiData', () => ({ data, error: ref(null), execute }))
    vi.stubGlobal('navigateTo', navigate)
  })

  afterEach(() => vi.unstubAllGlobals())

  function render(page: EnforcementPageData, banned = false) {
    return mount(List, {
      props: { initial: page, userId: 4, banned },
      global: {
        components: {
          SpaceSettingEnforcementItem: Item,
          SpaceSettingEnforcementAccount: Account,
          SpaceSettingEnforcementAppealDialog: AppealDialog,
        },
        stubs: {
          LoadingOverlay: true,
          Paginator: true,
          FilterSelect: true,
        },
      },
    })
  }

  it('lists every enforcement of the page and counts both states', () => {
    const wrapper = render(pageOf([31, 30]))
    expect(wrapper.findAll('article').map(node => node.attributes('data-id'))).toEqual(['31', '30'])
    expect(wrapper.text()).toContain('当前 3')
    expect(wrapper.text()).toContain('历史 12')
  })

  it('says there is nothing in the state shown', () => {
    expect(render(pageOf([])).text()).toContain('目前没有处理记录')
    expect(render(pageOf([], { state: 'ended', kind: null })).text()).toContain('没有历史记录')
  })

  it('moves to the other state through the address, back on the first page, keeping the kind', async () => {
    const wrapper = render(pageOf([30], { state: 'active', kind: 'rate' }))
    const ended = wrapper.findAll('button').find(node => node.text().startsWith('历史'))!
    await ended.trigger('click')

    expect(navigate).toHaveBeenCalledWith({ query: { state: 'ended', kind: 'rate' } })
  })

  it('opens the appeal dialog on the enforcement the user picked', async () => {
    const wrapper = render(pageOf([31, 30]))
    wrapper.findAllComponents(Item)[1].vm.$emit('appeal')
    await flushPromises()

    expect(wrapper.getComponent(AppealDialog).props()).toMatchObject({
      open: true,
      enforcementId: 30,
    })
  })

  it('reloads the page in place once an appeal is filed', async () => {
    const wrapper = render(pageOf([30]))
    const filed = pageOf([30])
    filed.list.items[0] = {
      ...filed.list.items[0],
      appealable: false,
      appeal: {
        status: 'PENDING',
        decision_note: null,
        created_at: '2026-12-02T00:00:00.000Z',
        decided_at: null,
      },
    } as never
    data.value = filed
    wrapper.getComponent(AppealDialog).vm.$emit('submitted')
    await flushPromises()

    expect(execute).toHaveBeenCalledTimes(1)
    expect(wrapper.getComponent(Item).props('item')).toMatchObject({
      appealable: false,
      appeal: { status: 'PENDING' },
    })
  })

  it('opens the same dialog on the ban named at the top, and shows its appeal there once filed', async () => {
    const page = pageOf([30])
    page.summary.account = { ...page.list.items[0], id: 41, action: 'BAN' } as never
    const wrapper = render(page, true)
    expect(wrapper.getComponent(Account).props()).toMatchObject({ item: { id: 41 }, banned: true })
    expect(wrapper.getComponent(Item).props('banned')).toBe(true)

    wrapper.getComponent(Account).vm.$emit('appeal')
    await flushPromises()
    expect(wrapper.getComponent(AppealDialog).props()).toMatchObject({
      open: true,
      enforcementId: 41,
    })

    const filed = pageOf([30])
    filed.summary.account = {
      ...page.summary.account,
      appealable: false,
      appeal: { status: 'PENDING' },
    } as never
    data.value = filed
    wrapper.getComponent(AppealDialog).vm.$emit('submitted')
    await flushPromises()
    expect(wrapper.getComponent(Account).props('item')).toMatchObject({
      id: 41,
      appealable: false,
      appeal: { status: 'PENDING' },
    })
  })
})
