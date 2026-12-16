import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref, shallowRef } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import List from '../../../app/components/space/setting/enforcement/List.vue'
import type { EnforcementPageData } from '../../../server/api/pages/setting/enforcement.get'

function pageOf(ids: number[]): EnforcementPageData {
  return {
    list: {
      items: ids.map(id => ({
        id,
        action: 'VOID',
        target_type: 'comment',
        target_id: String(id),
        target_title: null,
        reasons: [],
        created_at: '2026-12-01T00:00:00.000Z',
        expires_at: null,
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
    state: { page: 1, page_size: 20 },
  } as unknown as EnforcementPageData
}

const Item = defineComponent({
  name: 'SpaceSettingEnforcementItem',
  props: { item: Object, userId: Number },
  emits: ['appeal'],
  setup: props => () => h('article', { 'data-id': (props.item as { id: number }).id }),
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

  beforeEach(() => {
    data.value = null
    execute.mockClear()
    vi.stubGlobal('useRoute', () => ({ query: {}, fullPath: '/setting/enforcement' }))
    vi.stubGlobal('useNuxtApp', () => ({ callHook: () => Promise.resolve() }))
    vi.stubGlobal('useHikariApiData', () => ({ data, error: ref(null), execute }))
  })

  afterEach(() => vi.unstubAllGlobals())

  function render(page: EnforcementPageData) {
    return mount(List, {
      props: { initial: page, userId: 4 },
      global: {
        components: {
          SpaceSettingEnforcementItem: Item,
          SpaceSettingEnforcementAppealDialog: AppealDialog,
        },
        stubs: { LoadingOverlay: true, Paginator: true },
      },
    })
  }

  it('lists every enforcement of the page', () => {
    const wrapper = render(pageOf([31, 30]))
    expect(wrapper.findAll('article').map(node => node.attributes('data-id'))).toEqual(['31', '30'])
    expect(wrapper.text()).not.toContain('暂无处理记录')
  })

  it('says there is nothing on record when the account was never told of any enforcement', () => {
    const wrapper = render(pageOf([]))
    expect(wrapper.findAll('article')).toHaveLength(0)
    expect(wrapper.text()).toContain('暂无处理记录')
  })

  it('opens the appeal form on the enforcement the user picked', async () => {
    const wrapper = render(pageOf([31, 30]))
    wrapper.findAllComponents(Item)[1].vm.$emit('appeal')
    await nextTick()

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
})
