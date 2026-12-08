import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { H3Event } from 'h3'

const raw = vi.fn()
Object.assign(globalThis, { $fetch: { raw } })

function event(path: string) {
  return {
    path,
    node: { req: { headers: {} }, res: { statusCode: 200, setHeader: vi.fn() } },
    context: {
      params: { id: '7' },
      nitro: { runtimeConfig: { apiBase: 'http://api.test/api/v3' } },
    },
  } as unknown as H3Event
}

function success(data: unknown) {
  return {
    _data: { success: true, data, request_id: 'r1', timestamp: '2026-12-08T00:00:00.000Z' },
    headers: new Headers(),
    status: 200,
  }
}

async function load() {
  vi.resetModules()
  return (await import('../../server/api/pages/characters/[id]/revisions/compare.get')).default
}

describe('revision comparison page data', () => {
  beforeEach(() => {
    raw.mockReset()
  })

  it.each([
    '',
    '?from=3',
    '?to=9',
    '?from=undefined&to=undefined',
    '?from=3&to=x',
    '?from=0&to=9',
    '?from=-3&to=9',
    '?from=3.5&to=9',
  ])('answers the query "%s" with a 404 and leaves the backend alone', async query => {
    const handler = await load()

    await expect(
      handler(event(`/api/pages/characters/7/revisions/compare${query}`)),
    ).rejects.toMatchObject({ statusCode: 404 })
    expect(raw).not.toHaveBeenCalled()
  })

  it('compares the two revisions the address names', async () => {
    const handler = await load()
    raw.mockImplementation(async (url: string) =>
      success(url.endsWith('/comparison') ? { entries: [] } : { name: 'ルナ', trans_name: null }),
    )

    await expect(
      handler(event('/api/pages/characters/7/revisions/compare?from=3&to=9')),
    ).resolves.toEqual({ title: 'ルナ', comparison: { entries: [] } })
    expect(raw).toHaveBeenCalledWith(
      'http://api.test/api/v3/characters/7/comparison',
      expect.objectContaining({ query: { from: 3, to: 9 } }),
    )
  })
})
