import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { H3Event } from 'h3'

const raw = vi.fn()
Object.assign(globalThis, { $fetch: { raw } })

function event(id: number) {
  return {
    node: { req: { headers: {} }, res: { statusCode: 200, setHeader: vi.fn() } },
    context: {
      params: { id: String(id) },
      nitro: { runtimeConfig: { apiBase: 'http://api.test/api/v3' } },
    },
  } as unknown as H3Event & { node: { res: { statusCode: number } } }
}

function failure(code: string, details?: Record<string, unknown>) {
  return {
    _data: {
      success: false,
      error: { code, message: code, ...(details ? { details } : {}) },
      request_id: 'r1',
      timestamp: '2026-12-08T00:00:00.000Z',
    },
    headers: new Headers(),
    status: 404,
  }
}

function success(data: unknown) {
  return {
    _data: { success: true, data, request_id: 'r2', timestamp: '2026-12-08T00:00:00.000Z' },
    headers: new Headers(),
    status: 200,
  }
}

function answer(missing: ReturnType<typeof failure>) {
  raw.mockImplementation(async (url: string) =>
    url.includes('/rates') ? success({ items: [], total: 0 }) : missing,
  )
}

async function load() {
  vi.resetModules()
  return (await import('../../server/api/pages/mangas/[id]/rates.get')).default
}

describe('manga rates page data', () => {
  beforeEach(() => {
    raw.mockReset()
  })

  it('sends a merged manga to the rates page of the manga it was merged into', async () => {
    const handler = await load()
    answer(failure('WIKI_RESOURCE_MERGED', { merged_into: 9 }))

    await expect(handler(event(7))).resolves.toEqual({ redirect_to: '/mangas/9/rates' })
  })

  it('passes the not found error of a missing manga through', async () => {
    const handler = await load()
    const missing = failure('MANGA_NOT_FOUND')
    answer(missing)
    const request = event(7)

    await expect(handler(request)).resolves.toEqual(missing._data)
    expect(request.node.res.statusCode).toBe(404)
  })
})
