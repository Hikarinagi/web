import { createServer, request, type Server } from 'node:http'
import { once } from 'node:events'
import { createApp, createRouter, toNodeListener } from 'h3'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

describe('Cap proxy', () => {
  const upstream = vi.fn<(url: string, init: RequestInit) => Promise<Response>>()
  let server: Server
  let port: number
  let risk: Record<string, string>

  function send(
    path: string,
    options: { method?: string; headers?: Record<string, string>; body?: string } = {},
  ) {
    return new Promise<{ status: number; headers: Record<string, unknown>; body: string }>(
      (resolve, reject) => {
        const req = request(
          {
            hostname: '127.0.0.1',
            port,
            path,
            method: options.method ?? 'GET',
            headers: options.headers,
          },
          res => {
            const chunks: Buffer[] = []
            res.on('data', chunk => chunks.push(Buffer.from(chunk)))
            res.on('error', reject)
            res.on('end', () =>
              resolve({
                status: res.statusCode!,
                headers: res.headers,
                body: Buffer.concat(chunks).toString(),
              }),
            )
          },
        )
        req.on('error', reject)
        req.end(options.body)
      },
    )
  }

  function forwarded(call = 0) {
    const [url, init] = upstream.mock.calls[call]!
    return { url, init, headers: new Headers(init.headers) }
  }

  beforeEach(async () => {
    upstream.mockReset()
    risk = { capUrl: 'http://capd.internal:3000/', capSiteKey: 'site-key' }
    vi.stubGlobal('fetch', upstream)
    vi.stubGlobal('useRuntimeConfig', () => ({ risk }))
    const { default: handler } = await import('../../server/routes/_cap/[...path]')
    const router = createRouter().use('/_cap/**:path', handler)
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

  it('forwards a redeem with its method, body, origin and client address, and nothing that identifies the visitor', async () => {
    upstream.mockResolvedValue(
      new Response('{"success":true,"token":"t"}', {
        status: 200,
        headers: {
          'content-type': 'application/json',
          'access-control-allow-origin': 'https://id.example.test',
          vary: 'Origin',
        },
      }),
    )
    const body = JSON.stringify({ token: 'challenge', solutions: [1, 2, 3] })

    const response = await send('/_cap/site-key/redeem?wasm=0', {
      method: 'POST',
      body,
      headers: {
        origin: 'https://id.example.test',
        'content-type': 'application/json',
        'cf-connecting-ip': '203.0.113.9',
        'user-agent': 'Mozilla/5.0',
        cookie: 'hikari_access_token=secret; hk_device=abc',
        authorization: 'Bearer secret',
      },
    })

    expect(upstream).toHaveBeenCalledTimes(1)
    const { url, init, headers } = forwarded()
    expect(url).toBe('http://capd.internal:3000/site-key/redeem?wasm=0')
    expect(init.method).toBe('POST')
    expect(Buffer.from(init.body as Uint8Array).toString()).toBe(body)
    expect(headers.get('origin')).toBe('https://id.example.test')
    expect(headers.get('content-type')).toBe('application/json')
    expect(headers.get('cf-connecting-ip')).toBe('203.0.113.9')
    expect(headers.get('user-agent')).toBe('Mozilla/5.0')
    expect(headers.has('cookie')).toBe(false)
    expect(headers.has('authorization')).toBe(false)
    expect(response.status).toBe(200)
    expect(response.headers['access-control-allow-origin']).toBe('https://id.example.test')
    expect(response.headers.vary).toBe('Origin')
    expect(response.body).toBe('{"success":true,"token":"t"}')
  })

  it('passes a CORS preflight through untouched and returns capd answer to it', async () => {
    upstream.mockResolvedValue(
      new Response(null, {
        status: 204,
        headers: {
          'access-control-allow-origin': 'https://id.example.test',
          'access-control-allow-methods': 'POST',
          'access-control-allow-headers': 'content-type',
        },
      }),
    )

    const response = await send('/_cap/site-key/challenge', {
      method: 'OPTIONS',
      headers: {
        origin: 'https://id.example.test',
        'access-control-request-method': 'POST',
        'access-control-request-headers': 'content-type',
      },
    })

    const { url, init, headers } = forwarded()
    expect(url).toBe('http://capd.internal:3000/site-key/challenge')
    expect(init.method).toBe('OPTIONS')
    expect(init.body).toBeUndefined()
    expect(headers.get('access-control-request-method')).toBe('POST')
    expect(headers.get('access-control-request-headers')).toBe('content-type')
    expect(response.status).toBe(204)
    expect(response.headers['access-control-allow-methods']).toBe('POST')
    expect(response.headers['access-control-allow-headers']).toBe('content-type')
  })

  it.each([
    '/_cap/site-key/siteverify',
    '/_cap/site-key/stepup',
    '/_cap/site-key/accounts/sync',
    '/_cap/site-key/challenge/extra',
    '/_cap/site-key/../server/keys',
    '/_cap/site-key%2Fsiteverify',
    '/_cap/site-key/siteverify%2F',
    '/_cap/site-key/challenge%2F..%2Fsiteverify',
    '/_cap/site-key/',
    '/_cap/other-key/challenge',
    '/_cap/assets/widget.js',
    '/_cap/server/keys',
    '/_cap/auth',
    '/_cap/',
  ])('answers %s with 404 without asking capd', async path => {
    const response = await send(path, { method: 'POST' })

    expect(response.status).toBe(404)
    expect(upstream).not.toHaveBeenCalled()
  })

  it('answers 404 to everything while capd is not configured', async () => {
    risk = { capUrl: '', capSiteKey: 'site-key' }
    expect((await send('/_cap/site-key/challenge', { method: 'POST' })).status).toBe(404)
    risk = { capUrl: 'http://capd.internal:3000', capSiteKey: '' }
    expect((await send('/_cap/site-key/challenge', { method: 'POST' })).status).toBe(404)
    expect(upstream).not.toHaveBeenCalled()
  })
})
