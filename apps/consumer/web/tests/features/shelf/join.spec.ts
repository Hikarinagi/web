import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import type { MangaRate } from '~/features/manga/rate'
import { useJoin } from '~/features/shelf/useJoin'
import { useShelf } from '~/features/shelf/useShelf'

const request = vi.fn()
const toasted = vi.hoisted(() => vi.fn())
vi.mock('@hina-ui/vue', () => ({ toast: { success: toasted } }))

const mark = (part: Partial<MangaRate> = {}) =>
  ({
    id: 1,
    status: null,
    rate: null,
    rate_content: '',
    status_private: false,
    ...part,
  }) as MangaRate
const setting = (part: Record<string, unknown> = {}) => ({
  enabled: true,
  on_progress: false,
  on_status: true,
  on_favorite: true,
  statuses: ['GOING', 'PLAN'],
  ...part,
})

let notify: Record<string, unknown> | Error = setting()
let added: MangaRate = mark({ status: 'GOING' })
const calls: string[] = []

beforeEach(() => {
  localStorage.clear()
  calls.length = 0
  notify = setting()
  added = mark({ status: 'GOING' })
  toasted.mockReset()
  request.mockReset()
  request.mockImplementation((path: string, init?: { method?: string }) => {
    calls.push(`${init?.method ?? 'get'} ${path.replace('/api/v3/reader/me/', '')}`)
    if (path.endsWith('/notification')) {
      return notify instanceof Error ? Promise.reject(notify) : Promise.resolve(notify)
    }
    return Promise.resolve(init?.method === 'put' ? added : undefined)
  })
  vi.stubGlobal('hikariRequest', request)
  vi.stubGlobal('useAuthStore', () => ({ user: { id: 9 } }))
  vi.stubGlobal('useState', (_key: string, init: () => unknown) => ref(init()))
})
afterEach(() => vi.unstubAllGlobals())

function open(
  options: {
    rate?: MangaRate | null
    kept?: boolean
    settle?: () => Promise<unknown>
    id?: number
  } = {},
) {
  const rate = ref<MangaRate | null>(options.rate ?? null)
  let shelf!: ReturnType<typeof useShelf>
  let join!: ReturnType<typeof useJoin>
  const wrapper = mount(
    defineComponent({
      setup() {
        const id = options.id ?? 5
        shelf = useShelf({
          kind: 'manga',
          id,
          rate,
          kept: () => options.kept ?? false,
          settle: options.settle,
        })
        join = useJoin({ kind: 'manga', id, shelf })
        return () => h('div')
      },
    }),
  )
  return { rate, shelf, join, wrapper }
}

describe('what counts as being on the shelf', () => {
  it.each([
    ['nothing', null, false, false],
    ['a mark of being read', mark({ status: 'GOING' }), false, true],
    ['a plan', mark({ status: 'PLAN' }), false, true],
    ['a place kept from before', null, true, true],
    ['a score over a kept place', mark({ rate: 8 }), true, true],
    ['a finished mark over a kept place', mark({ status: 'COMPLETED' }), true, false],
    ['a dropped mark', mark({ status: 'DROPPED' }), false, false],
  ] as const)('%s', (_name, rate, kept, expected) => {
    expect(open({ rate, kept }).shelf.added.value).toBe(expected)
  })
})

describe('adding and removing', () => {
  it('saves the reading place first, so a chapter just finished counts', async () => {
    const { shelf } = open({
      settle: async () => {
        calls.push('settled')
      },
    })
    await shelf.add()
    expect(calls).toEqual(['settled', 'put manga/shelf/{manga_id}'])
    expect(shelf.added.value).toBe(true)
    expect(toasted).toHaveBeenCalledWith(
      '已加入书架',
      expect.objectContaining({ description: '已标记为「在看」。' }),
    )
  })

  it('keeps a score when the work leaves, and drops the mark entirely without one', async () => {
    const scored = open({ rate: mark({ status: 'GOING', rate: 8 }) })
    await scored.shelf.remove()
    expect(scored.rate.value).toMatchObject({ rate: 8, status: null })
    expect(scored.shelf.added.value).toBe(false)

    const bare = open({ rate: mark({ status: 'GOING' }) })
    await bare.shelf.remove()
    expect(bare.rate.value).toBeNull()
  })

  it('takes a kept place off the shelf too', async () => {
    const { shelf } = open({ kept: true })
    await shelf.remove()
    expect(shelf.added.value).toBe(false)
  })

  it('stays as it was when the request fails', async () => {
    request.mockRejectedValue(new Error('offline'))
    const { shelf } = open()
    await shelf.add()
    expect(shelf.added.value).toBe(false)
    expect(shelf.pending.value).toBe(false)
    expect(toasted).not.toHaveBeenCalled()
  })
})

describe('the offer to join while reading', () => {
  it('waits until it knows whether an update would be announced', async () => {
    const { join } = open()
    join.asked.value = true
    expect(join.offer.value).toBe(false)
    await flushPromises()
    expect(join.offer.value).toBe(true)
    expect(join.notified.value).toBe(true)
  })

  it.each([
    ['notices are off', setting({ enabled: false })],
    ['notices do not follow marks', setting({ on_status: false })],
    ['works being read are left out', setting({ statuses: ['PLAN'] })],
    ['the setting cannot be read', new Error('offline')],
  ])('does not promise an update when %s', async (_name, value) => {
    notify = value
    const { join } = open()
    join.asked.value = true
    await flushPromises()
    expect(join.offer.value).toBe(true)
    expect(join.notified.value).toBe(false)
  })

  it('never shows for a work already on the shelf, and asks nothing then', async () => {
    const { join } = open({ rate: mark({ status: 'PLAN' }) })
    join.asked.value = true
    await flushPromises()
    expect(join.offer.value).toBe(false)
    expect(calls).toEqual([])
  })

  it('stays after joining so it can be undone, without a toast on top', async () => {
    const { join, shelf } = open()
    join.asked.value = true
    await flushPromises()
    await join.join()
    expect(join.offer.value).toBe(true)
    expect(join.joined.value).toBe(true)
    expect(toasted).not.toHaveBeenCalled()

    await join.undo()
    expect(join.joined.value).toBe(false)
    expect(join.offer.value).toBe(true)
    expect(shelf.added.value).toBe(false)
  })

  it('is not shown again for a work once it was closed, but still is for others', async () => {
    const first = open()
    first.join.asked.value = true
    await flushPromises()
    first.join.close()
    await flushPromises()
    expect(first.join.offer.value).toBe(false)
    first.wrapper.unmount()

    const again = open()
    again.join.asked.value = true
    const other = open({ id: 6 })
    other.join.asked.value = true
    await flushPromises()
    expect(again.join.offer.value).toBe(false)
    expect(other.join.offer.value).toBe(true)
  })

  it('only leaves for now when closed after joining', async () => {
    const { join } = open()
    join.asked.value = true
    await flushPromises()
    await join.join()
    join.close()
    expect(join.offer.value).toBe(false)
    expect(localStorage.getItem('hikari:shelf-muted:manga')).not.toContain('5')
  })
})
