import { IncomingMessage, ServerResponse } from 'node:http'
import { Socket } from 'node:net'
import { H3Event } from 'h3'
import { describe, expect, it, vi } from 'vitest'

vi.stubGlobal('useRuntimeConfig', () => ({}))

const { copyBackendResponseHeaders, getProxyHeaders } =
  await import('../../server/utils/backend-request')

describe('the headers the backend proxy passes on', () => {
  it.each(['x-hikari-install', 'x-hikari-challenge', 'x-hikari-challenge-capable', 'user-agent'])(
    'keeps %s, which the risk checks read',
    name => {
      expect(getProxyHeaders({ [name]: 'a' }).get(name)).toBe('a')
    },
  )

  it.each(['x-hikari-device', 'x-hikari-env', 'x-anything'])(
    'drops %s, which a client may not set for itself this way',
    name => {
      expect(getProxyHeaders({ [name]: 'a' }).get(name)).toBeNull()
    },
  )
})

describe('the headers the backend proxy hands back', () => {
  const answered = (name: string) => {
    const request = new IncomingMessage(new Socket())
    const event = new H3Event(request, new ServerResponse(request))
    copyBackendResponseHeaders(event, new Headers({ [name]: 'a' }))
    return event.node.res.getHeader(name)
  }

  it.each(['deprecation', 'sunset', 'link', 'retry-after', 'x-ratelimit-remaining'])(
    'keeps %s, which callers of the open API read',
    name => {
      expect(answered(name)).toBe('a')
    },
  )

  it('drops a header nobody listed', () => {
    expect(answered('x-powered-by')).toBeUndefined()
  })
})
