import { describe, expect, it, vi } from 'vitest'

vi.stubGlobal('useRuntimeConfig', () => ({}))

const { getProxyHeaders } = await import('../../server/utils/backend-request')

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
