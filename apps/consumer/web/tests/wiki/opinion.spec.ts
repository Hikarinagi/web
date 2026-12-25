import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { shallowRef } from 'vue'
import Item from '~/components/wiki/changes/Item.vue'
import Opinion from '~/components/wiki/changes/Opinion.vue'
import Shell from '~/components/wiki/changes/Shell.vue'
import type { EditOpinion, WikiChange } from '~/features/wiki/changes'
import { patrolEdits } from '~/features/wiki/patrol'
import type { ChangesPageData } from '~~/server/api/pages/create/wiki/changes.get'

const reload = vi.fn()

vi.mock('~/features/wiki/composables/useChangesResults', () => ({
  RELOAD_CHANGES: Symbol('reload'),
  useChangesResults: (initial: ChangesPageData) => ({
    displayed: shallowRef(initial),
    state: shallowRef(initial.state),
    pending: shallowRef(false),
    reload,
  }),
}))

const change = {
  id: 5663,
  editor: { id: 50770, name: 'luhj', nickname: 'luhj' },
  batch: { id: 1, task: null, imported: false, reverted_at: null },
  summary: '修改了中文简介',
  note: null,
  basis: null,
  clause: null,
  created_at: '2026-11-16T15:16:03.571Z',
  applied_at: '2026-11-16T15:16:03.571Z',
  patrolled_at: null,
  reverted_at: null,
  entry_count: 1,
  entries: [
    { id: 72120, type: 'MANGA', label: '女朋友', summary: null, reverted_at: null, revision: 3 },
  ],
  opinion: null,
} as unknown as WikiChange

const ids = (count: number) => Array.from({ length: count }, (_, at) => at + 1)

afterEach(() => {
  vi.unstubAllGlobals()
  reload.mockReset()
})

describe('what the bot thinks of an edit', () => {
  const show = (opinion: EditOpinion | null) =>
    mount(Item, {
      props: { change: { ...change, opinion }, to: '/create/wiki/changes/5663' },
      global: {
        components: { WikiChangesOpinion: Opinion },
        stubs: { Avatar: true, UserName: true },
      },
    }).text()

  it.each([
    ['FINE', '机器人核对：没有问题'],
    ['WRONG', '机器人核对：存在问题'],
    ['UNSURE', '机器人核对：无法判断'],
  ] as const)('is told on its row: %s', (verdict, said) => {
    const text = show({ verdict, note: '与官网一致' })
    expect(text).toContain(said)
    expect(text).toContain('与官网一致')
  })

  it('is left out where there is none', () => {
    expect(show(null)).not.toContain('机器人核对')
  })
})

describe('checking edits in batches', () => {
  it('sends at most a hundred at a time, one after another', async () => {
    const sent: number[][] = []
    await patrolEdits(ids(250), async batch => sent.push(batch))
    expect(sent.map(batch => batch.length)).toEqual([100, 100, 50])
    expect(sent.flat()).toEqual(ids(250))
  })

  it('stops at a batch that fails', async () => {
    const send = vi.fn().mockResolvedValueOnce(null).mockRejectedValueOnce(new Error('refused'))
    await expect(patrolEdits(ids(250), send)).rejects.toThrow('refused')
    expect(send).toHaveBeenCalledTimes(2)
  })
})

describe('confirming what the bot found right', () => {
  function open(page: { f?: string; patrol?: boolean; fine?: number[] } = {}) {
    const { f = 'unchecked', patrol = true, fine = ids(120) } = page
    const confirm = vi.fn()
    const request = vi.fn().mockResolvedValue(null)
    const refresh = vi.fn()
    vi.stubGlobal('useRoute', () => ({ params: {} }))
    vi.stubGlobal('useCreatorPermissions', () => ({ canAny: () => patrol }))
    vi.stubGlobal('useHikariConfirm', () => ({ confirm }))
    vi.stubGlobal('useRefreshOnSaved', () => {})
    vi.stubGlobal('hikariRequest', request)
    vi.stubGlobal('refreshNuxtData', refresh)
    const initial = {
      list: { items: [change], meta: { total_items: 130, total_pages: 1 } },
      state: { f, page: 1, page_size: 30 },
      fine,
    } as unknown as ChangesPageData
    const wrapper = mount(Shell, {
      props: { initial },
      global: {
        stubs: {
          ScrollArea: { template: '<section><slot /></section>' },
          WikiChangesItem: {
            emits: ['update:selected'],
            template: '<button class="row" @click="$emit(\'update:selected\', true)" />',
          },
        },
      },
    })
    return { wrapper, confirm, request, refresh }
  }

  it('asks once, then sends them in batches and reads the list and the badge again', async () => {
    const { wrapper, confirm, request, refresh } = open()
    const button = wrapper.findAll('button').find(item => item.text().includes('确认没有问题'))
    expect(button?.text()).toBe('确认没有问题的 120 条')
    await button?.trigger('click')

    const [asked] = confirm.mock.calls[0]!
    expect(asked).toMatchObject({
      title: '将 120 条修改标记为已检查？',
      confirmText: '标记为已检查',
      cancelText: '取消',
    })
    expect(request).not.toHaveBeenCalled()

    await asked.onConfirm()
    await flushPromises()
    expect(request.mock.calls.map(([, options]) => options.body.edit_ids.length)).toEqual([100, 20])
    expect(reload).toHaveBeenCalledTimes(1)
    expect(refresh).toHaveBeenCalledWith('wiki-unchecked-count')
  })

  it('gives way to the button of the edits picked by hand', async () => {
    const { wrapper } = open()
    await wrapper.find('.row').trigger('click')
    expect(wrapper.text()).toContain('将 1 条标记为已检查')
    expect(wrapper.text()).not.toContain('确认没有问题')
  })

  it.each([{ patrol: false }, { f: 'all' }, { fine: [] }])('is not offered with %o', page => {
    expect(open(page).wrapper.text()).not.toContain('确认没有问题')
  })
})
