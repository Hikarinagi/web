import { createHmac } from 'node:crypto'
import { createServer, request, type Server } from 'node:http'
import { once } from 'node:events'
import { createApp, createRouter, defineEventHandler, toNodeListener } from 'h3'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../server/utils/public-cache', () => ({ cachedPublicBackendBody: vi.fn() }))

const SECRET = 'device-secret'
const ENV = 'Qm9vdHN0cmFwX2VudjAxMg'

function signed(id: string) {
  return `${id}${createHmac('sha256', SECRET).update(id).digest('base64url')}`
}

describe('environment header through the Nitro proxy', () => {
  const raw = vi.fn()
  let server: Server
  let port: number

  function send(path: string, headers: Record<string, string> = {}) {
    return new Promise<number>((resolve, reject) => {
      const req = request({ hostname: '127.0.0.1', port, path, headers }, res => {
        res.resume()
        res.on('error', reject)
        res.on('end', () => resolve(res.statusCode!))
      })
      req.on('error', reject)
      req.end()
    })
  }

  function backendHeader(name: string, call = 0) {
    return (raw.mock.calls[call]?.[1] as { headers: Headers }).headers.get(name)
  }

  beforeEach(async () => {
    raw.mockReset()
    raw.mockResolvedValue({ status: 200, headers: new Headers(), _data: { success: true } })
    vi.stubGlobal('$fetch', { raw })
    vi.stubGlobal('useRuntimeConfig', () => ({
      apiBase: 'http://api.test/api/v3',
      oidc: { issuer: 'http://identity.test', clientId: 'web' },
      risk: { deviceSecret: SECRET, deviceCookie: 'hk_device', deviceCookieDomain: '' },
    }))
    const { default: proxy } = await import('../../server/api/v3/[...path]')
    const { fetchBackendData } = await import('../../server/utils/backend-api')
    const router = createRouter()
      .use('/api/v3/**:path', proxy)
      .use(
        '/api/pages/me',
        defineEventHandler(event => fetchBackendData(event, '/api/v3/user/me' as never)),
      )
    server = createServer(toNodeListener(createApp().use(router)))
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    port = (server.address() as { port: number }).port
  })

  afterEach(async () => {
    server?.closeAllConnections()
    if (server) await new Promise<void>(resolve => server.close(() => resolve()))
    vi.unstubAllGlobals()
  })

  it.each(['/api/v3/user/me', '/api/pages/me'])(
    'passes a well-formed value on %s to the backend unchanged',
    async path => {
      const status = await send(path, { 'x-hikari-env': ENV })

      expect(status).toBe(200)
      expect(raw).toHaveBeenCalledTimes(1)
      expect(backendHeader('x-hikari-env')).toBe(ENV)
    },
  )

  it.each([
    ['one character short', ENV.slice(1)],
    ['one character long', `${ENV}A`],
    ['standard base64 characters', `${ENV.slice(0, 20)}+/`],
    ['padding', `${ENV.slice(0, 20)}==`],
    ['two values', `${ENV}, ${ENV}`],
    ['surrounding text', `v1:${ENV}`],
  ])('drops a value with %s', async (_, value) => {
    await send('/api/v3/user/me', { 'x-hikari-env': value })
    await send('/api/pages/me', { 'x-hikari-env': value })

    expect(raw).toHaveBeenCalledTimes(2)
    expect(backendHeader('x-hikari-env', 0)).toBeNull()
    expect(backendHeader('x-hikari-env', 1)).toBeNull()
  })

  it('never makes one up when the browser sent none', async () => {
    await send('/api/v3/user/me', { cookie: `hk_device=${signed('k3Jx9QvB2mZt7LpW4nYc8A')}` })
    await send('/api/pages/me')

    expect(backendHeader('x-hikari-env', 0)).toBeNull()
    expect(backendHeader('x-hikari-env', 1)).toBeNull()
  })

  it('still drops a device header the browser sent, next to a valid environment', async () => {
    const id = 'k3Jx9QvB2mZt7LpW4nYc8A'

    await send('/api/v3/user/me', {
      'x-hikari-env': ENV,
      'x-hikari-device': signed('AAAAAAAAAAAAAAAAAAAAAA'),
    })
    await send('/api/v3/user/me', {
      cookie: `hk_device=${signed(id)}`,
      'x-hikari-env': ENV,
      'x-hikari-device': signed('AAAAAAAAAAAAAAAAAAAAAA'),
    })

    expect(backendHeader('x-hikari-device', 0)).toBeNull()
    expect(backendHeader('x-hikari-env', 0)).toBe(ENV)
    expect(backendHeader('x-hikari-device', 1)).toBe(signed(id))
    expect(backendHeader('x-hikari-env', 1)).toBe(ENV)
  })
})
