import {
  AUTHORIZATION_HEADER,
  CONTENT_TYPE_HEADER,
  RETRY_AFTER_HEADER,
  X_FORWARDED_FOR_HEADER,
  resolveClientIp,
} from '@hikarinagi/shared'
import { defineEventHandler, getRequestHeader, getRouterParam } from 'h3'

const SIGNALS = new Set(['traces', 'logs'])
const FORWARDED_HEADERS = [CONTENT_TYPE_HEADER, 'content-encoding', AUTHORIZATION_HEADER]
const RETURNED_HEADERS = [CONTENT_TYPE_HEADER, RETRY_AFTER_HEADER]
const MAX_BODY_BYTES = 4 * 1024 * 1024
const UPSTREAM_TIMEOUT_MS = 5_000

export default defineEventHandler(async event => {
  if (event.method !== 'POST') {
    return new Response(null, { status: 405, headers: { allow: 'POST' } })
  }
  const signal = getRouterParam(event, 'signal') ?? ''
  const endpoint = process.env.APM_ENDPOINT?.trim().replace(/\/+$/, '')
  if (!endpoint || !SIGNALS.has(signal)) return new Response(null, { status: 404 })
  if (Number(getRequestHeader(event, 'content-length') ?? 0) > MAX_BODY_BYTES) {
    return new Response(null, { status: 413, headers: { connection: 'close' } })
  }

  const req = event.node.req
  const body = await new Promise<Buffer<ArrayBuffer> | number>(resolve => {
    const chunks: Buffer[] = []
    let size = 0
    function finish(result: Buffer<ArrayBuffer> | number) {
      req.off('data', onData)
      req.off('end', onEnd)
      req.off('error', onError)
      resolve(result)
    }
    function onData(chunk: Buffer) {
      size += chunk.length
      if (size <= MAX_BODY_BYTES) return void chunks.push(chunk)
      req.pause()
      finish(413)
    }
    function onEnd() {
      finish(Buffer.concat(chunks))
    }
    function onError() {
      finish(400)
    }
    req.on('data', onData).on('end', onEnd).on('error', onError)
  })
  if (typeof body === 'number') {
    return new Response(null, { status: body, headers: { connection: 'close' } })
  }

  const headers = new Headers()
  for (const name of FORWARDED_HEADERS) {
    const value = getRequestHeader(event, name)
    if (value) headers.set(name, value)
  }
  const client = resolveClientIp({ headers: req.headers, ip: req.socket.remoteAddress })
  if (client) headers.set(X_FORWARDED_FOR_HEADER, client)

  try {
    const upstream = await fetch(`${endpoint}/v1/${signal}`, {
      method: 'POST',
      headers,
      body,
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    })
    const reply = new Headers()
    for (const name of RETURNED_HEADERS) {
      const value = upstream.headers.get(name)
      if (value) reply.set(name, value)
    }
    return new Response(upstream.body, { status: upstream.status, headers: reply })
  } catch (error) {
    const timedOut = error instanceof Error && error.name === 'TimeoutError'
    return new Response(null, { status: timedOut ? 504 : 502 })
  }
})
