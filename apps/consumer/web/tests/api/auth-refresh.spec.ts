import { createServer, request, type Server } from 'node:http'
import { once } from 'node:events'
import { createApp, createRouter, toNodeListener } from 'h3'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../server/utils/public-cache', () => ({ cachedPublicBackendBody: vi.fn() }))

const IDP_TOKEN_URL = 'http://identity.test/token'

function jwt(secondsLeft: number) {
  const payload = { sub: '1', exp: Math.floor(Date.now() / 1000) + secondsLeft }
  return ['e30', Buffer.from(JSON.stringify(payload)).toString('base64url'), 'sig'].join('.')
}

function ok(body: unknown = { success: true, data: { id: 1 } }) {
  return { status: 200, headers: new Headers(), _data: body }
}

const fresh = { status: 200, headers: new Headers(), _data: { access_token: 'fresh' } }

describe('Nitro proxy refreshes the login before sending an expiring access token', () => {
  const raw = vi.fn()
  let server: Server
  let url: string

  function send(path: string, cookie: string, method = 'GET') {
    return new Promise<{ status: number; cookies: string[] }>((resolve, reject) => {
      const req = request(url + path, { method, headers: { cookie } }, res => {
        res.resume()
        res.on('error', reject)
        res.on('end', () => {
          const header = res.headers['set-cookie']
          resolve({ status: res.statusCode!, cookies: header ?? [] })
        })
      })
      req.on('error', reject)
      req.end()
    })
  }

  function calls() {
    return raw.mock.calls.map(([target, options]) => ({
      target: target as string,
      cookie: (options as { headers: Headers }).headers.get('cookie'),
    }))
  }

  beforeEach(async () => {
    raw.mockReset()
    vi.stubGlobal('$fetch', { raw })
    vi.stubGlobal('useRuntimeConfig', () => ({
      apiBase: 'http://api.test/api/v3',
      oidc: { issuer: 'http://identity.test', clientId: 'web' },
    }))
    const { default: handler } = await import('../../server/api/v3/[...path]')
    const router = createRouter().use('/api/v3/**:path', handler)
    server = createServer(toNodeListener(createApp().use(router)))
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    url = `http://127.0.0.1:${(server.address() as { port: number }).port}`
  })

  afterEach(async () => {
    server?.closeAllConnections()
    if (server) await new Promise<void>(resolve => server.close(() => resolve()))
    vi.unstubAllGlobals()
  })

  it('refreshes first when the access token is about to expire', async () => {
    raw.mockResolvedValueOnce(fresh).mockResolvedValueOnce(ok())

    const response = await send(
      '/api/v3/user/me',
      `hikari_access_token=${jwt(30)}; hikari_refresh_token=expiring-rt`,
    )

    expect(response.status).toBe(200)
    expect(calls().map(call => call.target)).toEqual([
      IDP_TOKEN_URL,
      'http://api.test/api/v3/user/me',
    ])
    expect(calls()[1].cookie).toContain('hikari_access_token=fresh')
    expect(response.cookies.join('\n')).toContain('hikari_access_token=fresh')
  })

  it('refreshes first when the access token has already expired', async () => {
    raw.mockResolvedValueOnce(fresh).mockResolvedValueOnce(ok())

    await send(
      '/api/v3/user/me/favorites',
      `hikari_access_token=${jwt(-600)}; hikari_refresh_token=expired-rt`,
      'POST',
    )

    expect(calls().map(call => call.target)).toEqual([
      IDP_TOKEN_URL,
      'http://api.test/api/v3/user/me/favorites',
    ])
    expect(calls()[1].cookie).toContain('hikari_access_token=fresh')
  })

  it('refreshes first when only the refresh token is left', async () => {
    raw.mockResolvedValueOnce(fresh).mockResolvedValueOnce(ok())

    await send('/api/v3/user/me', 'hikari_refresh_token=lonely-rt')

    expect(calls().map(call => call.target)).toEqual([
      IDP_TOKEN_URL,
      'http://api.test/api/v3/user/me',
    ])
    expect(calls()[1].cookie).toContain('hikari_access_token=fresh')
  })

  it('sends a token with time left as it is', async () => {
    raw.mockResolvedValueOnce(ok())
    const token = jwt(10 * 60)

    await send('/api/v3/user/me', `hikari_access_token=${token}; hikari_refresh_token=valid-rt`)

    expect(calls()).toEqual([
      { target: 'http://api.test/api/v3/user/me', cookie: expect.stringContaining(token) },
    ])
  })

  it('does not refresh without a refresh token', async () => {
    raw.mockResolvedValueOnce(ok())

    await send('/api/v3/user/me', `hikari_access_token=${jwt(-600)}`)

    expect(calls().map(call => call.target)).toEqual(['http://api.test/api/v3/user/me'])
  })

  it('leaves auth routes alone', async () => {
    raw.mockResolvedValueOnce(ok())

    await send(
      '/api/v3/auth/session',
      `hikari_access_token=${jwt(-600)}; hikari_refresh_token=auth-rt`,
    )

    expect(calls().map(call => call.target)).toEqual(['http://api.test/api/v3/auth/session'])
  })

  it('does not refresh a second time when the backend still rejects the refreshed token', async () => {
    raw.mockResolvedValueOnce(fresh).mockResolvedValueOnce({
      status: 401,
      headers: new Headers(),
      _data: { success: false, error: { code: 'AUTH_TOKEN_INVALID', message: '' } },
    })

    const response = await send(
      '/api/v3/user/me',
      `hikari_access_token=${jwt(-600)}; hikari_refresh_token=rejected-rt`,
    )

    expect(response.status).toBe(401)
    expect(calls().map(call => call.target)).toEqual([
      IDP_TOKEN_URL,
      'http://api.test/api/v3/user/me',
    ])
  })

  it('still sends the request when the identity provider cannot be reached', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    raw.mockRejectedValueOnce(new Error('connect ECONNREFUSED')).mockResolvedValueOnce(ok())
    const token = jwt(-600)

    const response = await send(
      '/api/v3/user/me',
      `hikari_access_token=${token}; hikari_refresh_token=unreachable-rt`,
    )

    expect(response.status).toBe(200)
    expect(calls().map(call => call.target)).toEqual([
      IDP_TOKEN_URL,
      'http://api.test/api/v3/user/me',
    ])
    expect(calls()[1].cookie).toContain(token)
    expect(warn).toHaveBeenCalledOnce()
    warn.mockRestore()
  })

  it('keeps refreshing after the fact when the token cannot be read', async () => {
    raw
      .mockResolvedValueOnce({ status: 401, headers: new Headers(), _data: null })
      .mockResolvedValueOnce(fresh)
      .mockResolvedValueOnce(ok())

    const response = await send(
      '/api/v3/user/me',
      'hikari_access_token=opaque; hikari_refresh_token=opaque-rt',
    )

    expect(response.status).toBe(200)
    expect(calls().map(call => call.target)).toEqual([
      'http://api.test/api/v3/user/me',
      IDP_TOKEN_URL,
      'http://api.test/api/v3/user/me',
    ])
  })
})
