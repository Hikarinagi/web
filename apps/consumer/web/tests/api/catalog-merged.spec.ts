import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { H3Event } from 'h3'

const raw = vi.fn()
Object.assign(globalThis, { $fetch: { raw } })

function event(params: Record<string, string>) {
  return {
    path: '/',
    node: { req: { headers: {} }, res: { statusCode: 200, setHeader: vi.fn() } },
    context: { params, nitro: { runtimeConfig: { apiBase: 'http://api.test/api/v3' } } },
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

const catalogs = {
  author: () => import('../../server/api/pages/light-novels/author/[id].get'),
  illustrator: () => import('../../server/api/pages/light-novels/illustrator/[id].get'),
  bunko: () => import('../../server/api/pages/light-novels/bunko/[id].get'),
  magazine: () => import('../../server/api/pages/mangas/magazine/[id].get'),
  staff: () => import('../../server/api/pages/mangas/staff/[relation]/[id].get'),
}

async function load(name: keyof typeof catalogs) {
  vi.resetModules()
  return (await catalogs[name]()).default
}

describe('catalog pages of a merged person or organization', () => {
  beforeEach(() => {
    raw.mockReset()
  })

  it.each([
    ['author', { id: '7' }, '/light-novels/author/9'],
    ['illustrator', { id: '7' }, '/light-novels/illustrator/9'],
    ['bunko', { id: '7' }, '/light-novels/bunko/9'],
    ['magazine', { id: '7' }, '/mangas/magazine/9'],
    ['staff', { relation: 'artist', id: '7' }, '/mangas/artist/9'],
  ] as const)('sends the %s page to the one it was merged into', async (name, params, to) => {
    const handler = await load(name)
    raw.mockResolvedValue(failure('WIKI_RESOURCE_MERGED', { merged_into: 9 }))

    await expect(handler(event(params))).resolves.toEqual({ redirect_to: to })
  })

  it('still answers an id that never existed with a 404', async () => {
    const handler = await load('author')
    raw.mockResolvedValue(failure('PERSON_NOT_FOUND'))
    const missing = event({ id: '7' })

    await expect(handler(missing)).resolves.toMatchObject({
      error: { code: 'PERSON_NOT_FOUND' },
    })
    expect(missing.node.res.statusCode).toBe(404)
  })
})
