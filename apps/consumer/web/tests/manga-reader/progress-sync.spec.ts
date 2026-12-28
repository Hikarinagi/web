import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { useProgressSync } from '~/components/manga/reader/composables/useProgressSync'

const request = vi.fn()

beforeEach(() => {
  vi.useFakeTimers()
  request.mockReset()
  request.mockResolvedValue(undefined)
  vi.stubGlobal('hikariRequest', request)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function mountSync(first = 1) {
  const page = ref(first)
  let sync!: ReturnType<typeof useProgressSync>
  const wrapper = mount(
    defineComponent({
      setup() {
        sync = useProgressSync({
          mangaId: 3,
          chapterId: 11,
          page: () => page.value,
          authenticated: () => true,
          paused: () => false,
        })
        return () => h('div')
      },
    }),
  )
  const pages = () => request.mock.calls.map(call => call[1].body.page)
  return { page, sync, wrapper, pages }
}

describe('saving the page of a manga', () => {
  it('gathers the pages turned in two seconds into one request', async () => {
    const { page, pages } = mountSync()
    page.value = 2
    await nextTick()
    page.value = 3
    await nextTick()
    expect(pages()).toEqual([])
    await vi.advanceTimersByTimeAsync(2000)
    expect(pages()).toEqual([3])
  })

  it('sends the last page at once when asked, and answers only after it is saved', async () => {
    const { page, sync, pages } = mountSync()
    page.value = 10
    await nextTick()
    let answer = () => {}
    request.mockReturnValue(new Promise<void>(done => (answer = done)))

    let saved = false
    void sync.flush()?.then(() => (saved = true))
    expect(pages()).toEqual([10])
    await vi.advanceTimersByTimeAsync(0)
    expect(saved).toBe(false)
    answer()
    await vi.advanceTimersByTimeAsync(0)
    expect(saved).toBe(true)
  })

  it('waits for a request already on its way instead of sending the page twice', async () => {
    const { page, sync, pages } = mountSync()
    page.value = 10
    await nextTick()
    let answer = () => {}
    request.mockReturnValue(new Promise<void>(done => (answer = done)))
    await vi.advanceTimersByTimeAsync(2000)

    let saved = false
    void sync.flush()?.then(() => (saved = true))
    await vi.advanceTimersByTimeAsync(0)
    expect(saved).toBe(false)
    answer()
    await vi.advanceTimersByTimeAsync(0)
    expect(saved).toBe(true)
    expect(pages()).toEqual([10])
  })
})
