import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref, shallowRef } from 'vue'
import NotificationsCenter from '../../app/components/notifications/Center.vue'
import { useUnread } from '../../app/features/notifications/useUnread'
import type { MessagesPageData } from '../../server/api/pages/messages.get'

const unreadOf = (total: number) => ({
  total,
  interaction: total,
  notification: 0,
  system: 0,
})

function pageOf(total: number): MessagesPageData {
  return {
    page: {
      items: [],
      meta: { page: 1, page_size: 20, total_items: 0, item_count: 0, total_pages: 0 },
    },
    summary: unreadOf(total),
    state: { type: 'all', page: 1, page_size: 20 },
  } as unknown as MessagesPageData
}

describe('notifications/Center.vue', () => {
  const connected = ref(true)
  const data = shallowRef<MessagesPageData | null>(null)
  let finishReload: () => void
  const execute = vi.fn(
    () =>
      new Promise<void>(resolve => {
        finishReload = resolve
      }),
  )
  const request = vi.fn(() => {
    useUnread().set(unreadOf(0))
    return Promise.resolve({ read_count: 3 })
  })

  beforeEach(() => {
    connected.value = true
    data.value = null
    execute.mockClear()
    request.mockClear()
    useUnread().set(null)
    vi.stubGlobal('useRoute', () => ({ query: {}, fullPath: '/messages' }))
    vi.stubGlobal('useRouter', () => ({ push: vi.fn() }))
    vi.stubGlobal('useNuxtApp', () => ({ callHook: () => Promise.resolve() }))
    vi.stubGlobal('useRealtime', () => ({ connected }))
    vi.stubGlobal('useHikariApiData', () => ({ data, error: ref(null), execute }))
    vi.stubGlobal('hikariRequest', request)
  })

  afterEach(() => vi.unstubAllGlobals())

  function mountCenter(total: number) {
    return mount(NotificationsCenter, {
      props: { initial: pageOf(total) },
      global: {
        stubs: {
          NotificationsItem: true,
          CreatorEmpty: true,
          LoadingOverlay: true,
          Paginator: true,
        },
      },
    })
  }

  const readAll = (wrapper: ReturnType<typeof mountCenter>) =>
    wrapper.findAll('button').find(button => button.text().includes('全部已读'))

  it('keeps the count at zero after reading all while the list is still reloading', async () => {
    const unread = useUnread()
    unread.set(unreadOf(3))
    const wrapper = mountCenter(3)
    await nextTick()

    await readAll(wrapper)!.trigger('click')
    await flushPromises()

    expect(request).toHaveBeenCalledWith('/api/v3/system-messages/read-all', { method: 'POST' })
    expect(execute).toHaveBeenCalledTimes(1)
    expect(unread.unreadCount.value).toBe(0)
    expect(readAll(wrapper)).toBeUndefined()

    data.value = pageOf(0)
    finishReload()
    await flushPromises()
    expect(unread.unreadCount.value).toBe(0)
  })

  it('follows the pushed count and lets the list fill it only without a connection', async () => {
    const unread = useUnread()
    unread.set(unreadOf(5))
    const wrapper = mountCenter(2)
    await nextTick()
    expect(unread.unreadCount.value).toBe(5)

    unread.set(unreadOf(1))
    await nextTick()
    expect(wrapper.text()).toContain('1')
    wrapper.unmount()

    connected.value = false
    mountCenter(2)
    await nextTick()
    expect(unread.unreadCount.value).toBe(2)
  })
})
