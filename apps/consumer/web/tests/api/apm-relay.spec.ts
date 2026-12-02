import { once } from 'node:events'
import { createServer, request, type IncomingHttpHeaders, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { createApp, createRouter, toNodeListener } from 'h3'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const MAX_BODY_BYTES = 4 * 1024 * 1024

interface SendOptions {
  method?: string
  headers?: Record<string, string>
  body?: Buffer
  chunks?: Buffer[]
  holdBody?: boolean
}

describe('APM relay', () => {
  const upstream = vi.fn<(url: string, init: RequestInit) => Promise<Response>>()
  let relay: Server
  let relayUrl: string

  function send(path: string, options: SendOptions = {}) {
    return new Promise<{ status: number; headers: IncomingHttpHeaders; body: string }>(
      (resolve, reject) => {
        const req = request(
          relayUrl + path,
          { method: options.method ?? 'POST', headers: options.headers },
          res => {
            const chunks: Buffer[] = []
            res.on('data', chunk => chunks.push(Buffer.from(chunk)))
            res.on('end', () => {
              resolve({
                status: res.statusCode!,
                headers: res.headers,
                body: Buffer.concat(chunks).toString(),
              })
              req.destroy()
            })
          },
        )
        req.on('error', reject)
        if (options.holdBody) {
          req.flushHeaders()
          return
        }
        for (const chunk of options.chunks ?? []) req.write(chunk)
        req.end(options.body)
      },
    )
  }

  function forwarded() {
    const [url, init] = upstream.mock.calls[0]!
    return { url, init, headers: init.headers as Headers, body: init.body as Buffer }
  }

  beforeEach(async () => {
    upstream.mockReset()
    upstream.mockImplementation(
      async () =>
        new Response('{"partialSuccess":{}}', {
          status: 200,
          headers: { 'content-type': 'application/json', 'x-internal': 'leak' },
        }),
    )
    vi.stubGlobal('fetch', upstream)
    vi.stubEnv('APM_ENDPOINT', 'http://apm.test:5030/')
    const { default: handler } = await import('../../server/routes/nagi/v1/[signal]')
    relay = createServer(
      toNodeListener(createApp().use(createRouter().use('/nagi/v1/:signal', handler))),
    )
    relay.listen(0, '127.0.0.1')
    await once(relay, 'listening')
    relayUrl = `http://127.0.0.1:${(relay.address() as AddressInfo).port}`
  })

  afterEach(async () => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
    relay.closeAllConnections()
    await new Promise<void>(resolve => relay.close(() => resolve()))
  })

  it('forwards a batch byte for byte with only the allowed headers', async () => {
    const body = Buffer.from(JSON.stringify({ resourceSpans: [{ scopeSpans: [] }] }))
    const response = await send('/nagi/v1/traces', {
      body,
      headers: {
        'content-type': 'application/json',
        'content-encoding': 'gzip',
        authorization: 'Bearer hkapm_web',
        cookie: 'hikari_access_token=secret',
        'cf-connecting-ip': '203.0.113.7',
        'x-forwarded-for': '198.51.100.1, 10.0.0.1',
        'user-agent': 'browser',
        origin: 'https://www.hikarinagi.org',
      },
    })
    expect(response.status).toBe(200)
    expect(response.body).toBe('{"partialSuccess":{}}')
    expect(response.headers['content-type']).toBe('application/json')
    expect(response.headers['x-internal']).toBeUndefined()
    expect(upstream).toHaveBeenCalledTimes(1)
    const { url, init, headers } = forwarded()
    expect(url).toBe('http://apm.test:5030/v1/traces')
    expect(init.method).toBe('POST')
    expect(Buffer.from(forwarded().body).equals(body)).toBe(true)
    expect(Object.fromEntries(headers.entries())).toEqual({
      'content-type': 'application/json',
      'content-encoding': 'gzip',
      authorization: 'Bearer hkapm_web',
      'x-forwarded-for': '203.0.113.7',
    })
  })

  it('names the socket address as the client when no proxy header does', async () => {
    const response = await send('/nagi/v1/logs', {
      body: Buffer.from('{"resourceLogs":[]}'),
      headers: { 'content-type': 'application/json', authorization: 'Bearer hkapm_web' },
    })
    expect(response.status).toBe(200)
    expect(forwarded().url).toBe('http://apm.test:5030/v1/logs')
    expect(forwarded().headers.get('x-forwarded-for')).toBe('127.0.0.1')
  })

  it.each([503, 429, 400])('returns APM status %i as is with its Retry-After', async status => {
    upstream.mockResolvedValue(
      new Response('{"code":8}', {
        status,
        headers: { 'retry-after': '5', 'content-type': 'application/json' },
      }),
    )
    const response = await send('/nagi/v1/logs', { body: Buffer.from('{}') })
    expect(response.status).toBe(status)
    expect(response.headers['retry-after']).toBe('5')
    expect(response.body).toBe('{"code":8}')
  })

  it('bounds the wait for the APM with a timeout signal', async () => {
    await send('/nagi/v1/logs', { body: Buffer.from('{}') })
    const { signal } = forwarded().init
    expect(signal).toBeInstanceOf(AbortSignal)
    expect(signal!.aborted).toBe(false)
  })

  it('answers 504 when the APM times out', async () => {
    upstream.mockRejectedValue(
      new DOMException('The operation was aborted due to timeout', 'TimeoutError'),
    )
    const response = await send('/nagi/v1/logs', { body: Buffer.from('{}') })
    expect(response.status).toBe(504)
  })

  it('answers 502 when the APM cannot be reached', async () => {
    upstream.mockRejectedValue(new TypeError('fetch failed'))
    const response = await send('/nagi/v1/logs', { body: Buffer.from('{}') })
    expect(response.status).toBe(502)
  })

  it('refuses a declared body over 4 MiB without reading it', async () => {
    const response = await send('/nagi/v1/traces', {
      holdBody: true,
      headers: { 'content-length': String(MAX_BODY_BYTES + 1) },
    })
    expect(response.status).toBe(413)
    expect(upstream).not.toHaveBeenCalled()
  })

  it('refuses a streamed body that grows past 4 MiB', async () => {
    const mib = Buffer.alloc(1024 * 1024, 97)
    const response = await send('/nagi/v1/traces', {
      chunks: [mib, mib, mib, mib, Buffer.from('x')],
    })
    expect(response.status).toBe(413)
    expect(upstream).not.toHaveBeenCalled()
  })

  it('forwards a body of exactly 4 MiB', async () => {
    const response = await send('/nagi/v1/logs', { body: Buffer.alloc(MAX_BODY_BYTES, 97) })
    expect(response.status).toBe(200)
    expect(forwarded().body.length).toBe(MAX_BODY_BYTES)
  })

  it('only relays POST to the trace and log endpoints', async () => {
    const get = await send('/nagi/v1/logs', { method: 'GET' })
    expect(get.status).toBe(405)
    expect(get.headers.allow).toBe('POST')
    const metrics = await send('/nagi/v1/metrics', { body: Buffer.from('{}') })
    expect(metrics.status).toBe(404)
    expect(upstream).not.toHaveBeenCalled()
  })

  it('answers 404 when no APM is configured', async () => {
    vi.stubEnv('APM_ENDPOINT', '')
    const response = await send('/nagi/v1/logs', { body: Buffer.from('{}') })
    expect(response.status).toBe(404)
    expect(upstream).not.toHaveBeenCalled()
  })
})
