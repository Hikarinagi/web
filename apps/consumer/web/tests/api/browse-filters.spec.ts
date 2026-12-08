import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { H3Event } from 'h3'

const raw = vi.fn()
Object.assign(globalThis, { $fetch: { raw } })

function event(path: string) {
  return {
    path,
    node: { req: { headers: {} }, res: { statusCode: 200, setHeader: vi.fn() } },
    context: { params: {}, nitro: { runtimeConfig: { apiBase: 'http://api.test/api/v3' } } },
  } as unknown as H3Event
}

function success(data: unknown) {
  return {
    _data: { success: true, data, request_id: 'r1', timestamp: '2026-12-08T00:00:00.000Z' },
    headers: new Headers(),
    status: 200,
  }
}

function failure(status: number, code: string, details?: Record<string, unknown>) {
  return {
    _data: {
      success: false,
      error: { code, message: code, ...(details ? { details } : {}) },
      request_id: 'r2',
      timestamp: '2026-12-08T00:00:00.000Z',
    },
    headers: new Headers(),
    status,
  }
}

const list = { items: [], meta: { total_items: 0, total_pages: 0, page: 1, page_size: 40 } }

function answer(entities: Record<string, ReturnType<typeof success | typeof failure>>) {
  raw.mockImplementation(async (url: string) => {
    const path = url.replace('http://api.test/api/v3', '')
    return entities[path] ?? success(path.endsWith('/genres') ? [] : list)
  })
}

async function load(name: 'galgames' | 'light-novels' | 'mangas') {
  vi.resetModules()
  const modules = {
    galgames: () => import('../../server/api/pages/galgames/browse.get'),
    'light-novels': () => import('../../server/api/pages/light-novels/browse.get'),
    mangas: () => import('../../server/api/pages/mangas/browse.get'),
  }
  return (await modules[name]()).default
}

describe('browse page data with filters naming gone entries', () => {
  beforeEach(() => {
    raw.mockReset()
  })

  it('drops a tag that no longer exists and follows a merged producer, keeping the live staff', async () => {
    const handler = await load('galgames')
    answer({
      '/tags/7': failure(404, 'TAG_NOT_FOUND'),
      '/producers/11': failure(404, 'WIKI_RESOURCE_MERGED', { merged_into: 12 }),
      '/people/5': success({ id: 5, name: 'staff' }),
    })

    await expect(
      handler(
        event(
          '/api/pages/galgames/browse?page=2&producers=11&tag_groups=include.and.7&staff=5&lang=ja',
        ),
      ),
    ).resolves.toEqual({ redirect_to: '/galgames/browse?page=2&lang=ja&producers=12&staff=5' })
  })

  it('keeps every filter when the lookups succeed or fail for another reason', async () => {
    const handler = await load('galgames')
    answer({
      '/tags/7': failure(503, 'COMMON_SERVICE_UNAVAILABLE'),
      '/tags/8': success({ id: 8, name: 'tag' }),
      '/producers/11': success({ id: 11, name: 'brand' }),
    })

    const data = await handler(
      event('/api/pages/galgames/browse?producers=11&tag_groups=include.and.7.8'),
    )
    expect(data).not.toHaveProperty('redirect_to')
    expect(data.selected_filter_labels).toEqual({
      producers: [{ id: 11, name: 'brand' }],
      tags: [{ id: 8, name: 'tag' }],
      staff: [],
    })
  })

  it('drops the gone label of a light novel browse and keeps its live tags', async () => {
    const handler = await load('light-novels')
    answer({
      '/producers/40': failure(404, 'PRODUCER_NOT_FOUND'),
      '/tags/8': success({ id: 8, name: 'tag' }),
    })

    await expect(
      handler(event('/api/pages/light-novels/browse?bunko_id=40&tag_groups=include.and.8')),
    ).resolves.toEqual({ redirect_to: '/light-novels/browse?tag_groups=include.and.8' })
  })

  it('follows a merged magazine of a manga browse', async () => {
    const handler = await load('mangas')
    answer({ '/producers/40': failure(404, 'WIKI_RESOURCE_MERGED', { merged_into: 41 }) })

    await expect(handler(event('/api/pages/mangas/browse?magazine_id=40'))).resolves.toEqual({
      redirect_to: '/mangas/browse?magazine_id=41',
    })
  })
})
