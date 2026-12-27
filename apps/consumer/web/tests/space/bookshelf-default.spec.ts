import type { H3Event } from 'h3'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { readSpaceRouteQuery, spaceTabBffPath } from '~/features/space/route'
import { fetchTab } from '~/features/space/server/page-bff'
import { fetchBackendData } from '~~/server/utils/backend-api'

vi.mock('~~/server/utils/backend-api', () => ({ fetchBackendData: vi.fn() }))

const request = vi.mocked(fetchBackendData)
const event = (query: string) => ({ path: `/api/pages/space/1/tab${query}` }) as unknown as H3Event
const answer = (novel: string | null, manga: string | null) =>
  request.mockImplementation(((_: H3Event, path: string) => {
    const last = path.includes('/manga/') ? manga : novel
    if (path.endsWith('/stats')) return Promise.resolve({})
    if (path.endsWith('/counts')) return Promise.resolve({ going: 2, plan: 1 })
    return Promise.resolve({ items: last ? [{ last_read: last, on_shelf: true }] : [], meta: {} })
  }) as never)

const bookshelf = async (query: string) =>
  (await fetchTab(event(query), 1, 'bookshelf', true)).bookshelf
const shelfOf = async (query: string) => (await bookshelf(query))?.shelf
const asked = () => request.mock.calls.map(call => call[1])

describe('the shelf a bookshelf opens on', () => {
  beforeEach(() => {
    request.mockReset()
  })

  it('is the kind read last when the address names none, on every page of the list', async () => {
    answer('2026-12-14T14:15:33.734Z', '2026-12-16T16:47:36.864Z')
    expect(await shelfOf('?tab=bookshelf')).toBe('manga')
    expect(await shelfOf('?tab=bookshelf&page=2')).toBe('manga')
    answer('2026-12-14T14:15:33.734Z', '2026-12-11T17:45:13.768Z')
    expect(await shelfOf('?tab=bookshelf')).toBe('novel')
    answer('2026-12-14T14:15:33.734Z', null)
    expect(await shelfOf('?tab=bookshelf')).toBe('novel')
  })

  it('is the kind the address names, without looking at the other one', async () => {
    answer('2026-12-14T14:15:33.734Z', '2026-12-16T16:47:36.864Z')
    expect(await shelfOf('?tab=bookshelf&shelf=novel')).toBe('novel')
    expect(asked()).toEqual([
      '/api/v3/reader/me/shelf',
      '/api/v3/reader/me/shelf/counts',
      '/api/v3/reader/me/history',
    ])
  })

  it('looks for works read without joining only beside the ones being read', async () => {
    answer('2026-12-14T14:15:33.734Z', null)
    expect(await bookshelf('?tab=bookshelf&shelf=manga&view=plan')).toMatchObject({
      view: 'plan',
      counts: { going: 2, plan: 1 },
      loose: [],
    })
    expect(asked()).toEqual([
      '/api/v3/reader/me/manga/shelf',
      '/api/v3/reader/me/manga/shelf/counts',
    ])
    expect(request.mock.calls[0]?.[2]).toMatchObject({ query: { status: 'plan' } })
  })

  it('offers up to three works read lately that carry no mark and are not on the shelf', async () => {
    const item = (id: number, my_status: string | null, on_shelf: boolean) => ({
      manga_id: id,
      my_status,
      on_shelf,
    })
    request.mockImplementation(((_: H3Event, path: string) =>
      Promise.resolve(
        path.endsWith('/history')
          ? {
              items: [
                item(1, 'GOING', true),
                item(2, 'COMPLETED', false),
                item(3, null, false),
                item(4, null, true),
                item(5, 'DROPPED', false),
                item(6, null, false),
                item(7, null, false),
                item(8, null, false),
              ],
            }
          : { items: [], meta: {} },
      )) as never)
    const loose = (await bookshelf('?tab=bookshelf&shelf=manga'))?.loose as { manga_id: number }[]
    expect(loose.map(work => work.manga_id)).toEqual([3, 6, 7])
  })

  it('opens the history of the kind the address names, with reading time only for novels', async () => {
    answer('2026-12-14T14:15:33.734Z', '2026-12-16T16:47:36.864Z')
    const history = async (query: string) =>
      (await fetchTab(event(query), 1, 'history', true)).history
    expect(await history('?tab=history&shelf=manga')).toMatchObject({ shelf: 'manga', stats: null })
    expect(asked()).toEqual(['/api/v3/reader/me/manga/history'])
    expect((await history('?tab=history&shelf=novel'))?.stats).toEqual({})
  })

  it('gives neither to anyone but the owner', async () => {
    const page = await fetchTab(event('?tab=history'), 1, 'history', false)
    expect(page.history).toBeNull()
    expect((await fetchTab(event('?tab=bookshelf'), 1, 'bookshelf', false)).bookshelf).toBeNull()
    expect(request).not.toHaveBeenCalled()
  })

  it('keeps the kind and the half in the address of the request only when they were named', () => {
    const path = (query: Record<string, string>) => spaceTabBffPath(1, readSpaceRouteQuery(query))
    expect(path({ tab: 'bookshelf' })).toBe('/api/pages/space/1/tab?tab=bookshelf')
    expect(path({ tab: 'bookshelf', shelf: 'novel' })).toBe(
      '/api/pages/space/1/tab?tab=bookshelf&shelf=novel',
    )
    expect(path({ tab: 'bookshelf', shelf: 'comic', view: 'dropped' })).toBe(
      '/api/pages/space/1/tab?tab=bookshelf',
    )
    expect(path({ tab: 'bookshelf', shelf: 'manga', view: 'plan', page: '2' })).toBe(
      '/api/pages/space/1/tab?tab=bookshelf&shelf=manga&view=plan&page=2',
    )
    expect(path({ tab: 'history', shelf: 'manga', view: 'plan' })).toBe(
      '/api/pages/space/1/tab?tab=history&shelf=manga',
    )
  })
})
