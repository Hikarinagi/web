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
    return Promise.resolve(
      path.endsWith('/stats') ? {} : { items: last ? [{ last_read: last }] : [], meta: {} },
    )
  }) as never)

const shelfOf = async (query: string) =>
  (await fetchTab(event(query), 1, 'bookshelf', true)).bookshelf?.shelf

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
    expect(request.mock.calls.map(call => call[1])).toEqual([
      '/api/v3/reader/me/reading',
      '/api/v3/reader/me/stats',
    ])
  })

  it('keeps the kind in the address of the request only when it was named', () => {
    const path = (query: Record<string, string>) => spaceTabBffPath(1, readSpaceRouteQuery(query))
    expect(path({ tab: 'bookshelf' })).toBe('/api/pages/space/1/tab?tab=bookshelf')
    expect(path({ tab: 'bookshelf', shelf: 'novel' })).toBe(
      '/api/pages/space/1/tab?tab=bookshelf&shelf=novel',
    )
    expect(path({ tab: 'bookshelf', shelf: 'comic' })).toBe('/api/pages/space/1/tab?tab=bookshelf')
  })
})
