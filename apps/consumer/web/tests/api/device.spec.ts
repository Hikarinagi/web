import { createHmac } from 'node:crypto'
import { createServer, request, type Server } from 'node:http'
import { once } from 'node:events'
import {
  createApp,
  createRouter,
  defineEventHandler,
  getProxyRequestHeaders,
  toNodeListener,
} from 'h3'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../server/utils/public-cache', () => ({ cachedPublicBackendBody: vi.fn() }))

const SECRET = 'device-secret'

function signed(id: string, secret = SECRET) {
  return `${id}${createHmac('sha256', secret).update(id).digest('base64url')}`
}

describe('device cookie', () => {
  const raw = vi.fn()
  let server: Server
  let port: number
  let risk: Record<string, string>

  function send(path: string, headers: Record<string, string> = {}) {
    return new Promise<{ status: number; cookies: string[]; body: string }>((resolve, reject) => {
      const req = request({ hostname: '127.0.0.1', port, path, headers }, res => {
        const chunks: Buffer[] = []
        res.on('data', chunk => chunks.push(Buffer.from(chunk)))
        res.on('error', reject)
        res.on('end', () =>
          resolve({
            status: res.statusCode!,
            cookies: res.headers['set-cookie'] ?? [],
            body: Buffer.concat(chunks).toString(),
          }),
        )
      })
      req.on('error', reject)
      req.end()
    })
  }

  function issued(cookies: string[]) {
    return cookies.find(cookie => cookie.startsWith('hk_device='))
  }

  function valueOf(cookie: string | undefined) {
    return cookie?.split(';')[0]?.slice('hk_device='.length)
  }

  function backendDevice(call = 0) {
    return (raw.mock.calls[call]?.[1] as { headers: Headers }).headers.get('x-hikari-device')
  }

  beforeEach(async () => {
    raw.mockReset()
    raw.mockResolvedValue({ status: 200, headers: new Headers(), _data: { success: true } })
    risk = { deviceSecret: SECRET, deviceCookie: 'hk_device', deviceCookieDomain: '' }
    vi.stubGlobal('$fetch', { raw })
    vi.stubGlobal('useRuntimeConfig', () => ({
      apiBase: 'http://api.test/api/v3',
      oidc: { issuer: 'http://identity.test', clientId: 'web' },
      risk,
    }))
    const { default: device } = await import('../../server/middleware/device')
    const { default: proxy } = await import('../../server/api/v3/[...path]')
    const { fetchBackendData } = await import('../../server/utils/backend-api')
    const router = createRouter()
      .use('/api/v3/**:path', proxy)
      .use(
        '/api/pages/me',
        defineEventHandler(event => fetchBackendData(event, '/api/v3/user/me' as never)),
      )
      .use(
        '/ssr',
        defineEventHandler(event => getProxyRequestHeaders(event).cookie ?? ''),
      )
      .use(
        '/galgames/1',
        defineEventHandler(async event => {
          const page = await send('/api/pages/me', getProxyRequestHeaders(event))
          return page.status
        }),
      )
    server = createServer(toNodeListener(createApp().use(device).use(router)))
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    port = (server.address() as { port: number }).port
  })

  afterEach(async () => {
    server?.closeAllConnections()
    if (server) await new Promise<void>(resolve => server.close(() => resolve()))
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it('issues a signed cookie on a page request and sends it with what the page fetches from the backend', async () => {
    const response = await send('/galgames/1', { cookie: 'hikari_visitor=v1' })

    const cookie = issued(response.cookies)
    const value = valueOf(cookie)!
    expect(response.body).toBe('200')
    expect(value).toMatch(/^[\w-]{65}$/)
    expect(value).toBe(signed(value.slice(0, 22)))
    expect(Buffer.from(value.slice(0, 22), 'base64url')).toHaveLength(16)
    expect(cookie).toContain('Max-Age=34560000')
    expect(cookie).toContain('Path=/')
    expect(cookie).toContain('HttpOnly')
    expect(cookie).toContain('SameSite=Lax')
    expect(cookie).not.toContain('Secure')
    expect(cookie).not.toContain('Domain=')
    expect(raw).toHaveBeenCalledTimes(1)
    expect(backendDevice()).toBe(value)
  })

  it('hands the new cookie to what the same request fetches on the server', async () => {
    const response = await send('/ssr', { cookie: 'hikari_visitor=v1' })

    expect(response.body).toBe(`hikari_visitor=v1; hk_device=${valueOf(issued(response.cookies))}`)
  })

  it('sends page data requests with the device too', async () => {
    const id = 'k3Jx9QvB2mZt7LpW4nYc8A'

    const response = await send('/api/pages/me', { cookie: `hk_device=${signed(id)}` })

    expect(response.status).toBe(200)
    expect(issued(response.cookies)).toBeUndefined()
    expect(backendDevice()).toBe(signed(id))
  })

  it('keeps a cookie whose signature verifies and replaces one whose signature does not', async () => {
    const id = 'k3Jx9QvB2mZt7LpW4nYc8A'

    const kept = await send('/galgames/1', { cookie: `hk_device=${signed(id)}` })
    const forged = await send('/galgames/1', {
      cookie: `hk_device=${signed(id, 'other-secret')}; hikari_visitor=v1`,
    })

    expect(issued(kept.cookies)).toBeUndefined()
    expect(backendDevice(0)).toBe(signed(id))
    const replaced = valueOf(issued(forged.cookies))!
    expect(replaced).not.toBe(signed(id, 'other-secret'))
    expect(replaced).toBe(signed(replaced.slice(0, 22)))
    expect(backendDevice(1)).toBe(replaced)
    expect(raw.mock.calls[1]?.[1].headers.get('cookie')).toBe(
      `hikari_visitor=v1; hk_device=${replaced}`,
    )
  })

  it('neither issues nor accepts a cookie with a bad signature on an API request', async () => {
    const response = await send('/api/v3/user/me', {
      cookie: `hk_device=${signed('k3Jx9QvB2mZt7LpW4nYc8A', 'other-secret')}`,
    })

    expect(issued(response.cookies)).toBeUndefined()
    expect(backendDevice()).toBeNull()
  })

  it('gives an app client with a bearer token and no cookie no cookie and no device', async () => {
    const response = await send('/api/v3/user/me', {
      authorization: 'Bearer app-token',
      'x-hikari-device': signed('AAAAAAAAAAAAAAAAAAAAAA'),
    })

    expect(response.status).toBe(200)
    expect(issued(response.cookies)).toBeUndefined()
    const headers = (raw.mock.calls[0]?.[1] as { headers: Headers }).headers
    expect(headers.get('authorization')).toBe('Bearer app-token')
    expect(headers.get('cookie')).toBeNull()
    expect(backendDevice()).toBeNull()
  })

  it('never passes on a device header the browser sent', async () => {
    const id = 'k3Jx9QvB2mZt7LpW4nYc8A'

    await send('/api/v3/user/me', {
      cookie: `hk_device=${signed(id)}`,
      'x-hikari-device': signed('AAAAAAAAAAAAAAAAAAAAAA'),
    })

    expect(backendDevice()).toBe(signed(id))
  })

  it('issues nothing and sends no device header without a secret', async () => {
    risk = { deviceSecret: '', deviceCookie: 'hk_device', deviceCookieDomain: '' }

    const page = await send('/galgames/1')
    const response = await send('/api/v3/user/me', {
      cookie: `hk_device=${signed('k3Jx9QvB2mZt7LpW4nYc8A')}`,
      'x-hikari-device': 'forged',
    })

    expect(issued(page.cookies)).toBeUndefined()
    expect(issued(response.cookies)).toBeUndefined()
    expect(backendDevice(0)).toBeNull()
    expect(backendDevice(1)).toBeNull()
  })

  it.each([
    '/api/v3/user/me',
    '/api/pages/me',
    '/api/graphql',
    '/_nuxt/entry.js',
    '/_fonts/noto.woff2',
    '/_cap/site-key/challenge',
    '/health',
    '/health/ready',
    '/favicon.ico',
    '/mascot/idle.png',
  ])('issues nothing on %s', async path => {
    const response = await send(path)

    expect(issued(response.cookies)).toBeUndefined()
  })

  it('marks the cookie Secure in production and scopes it to the configured domain', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    risk = { deviceSecret: SECRET, deviceCookie: 'hk_device', deviceCookieDomain: '.example.test' }

    const cookie = issued((await send('/')).cookies)

    expect(cookie).toContain('Secure')
    expect(cookie).toContain('Domain=.example.test')
  })
})
