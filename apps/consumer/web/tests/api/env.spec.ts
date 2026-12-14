import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const probe = vi.hoisted(() => ({ fingerprint: vi.fn<() => Promise<string>>() }))
const nuxt = vi.hoisted(() => ({
  useFetch: vi.fn((_url: unknown, options: Record<string, unknown>) => options),
}))

vi.mock('@hikarinagi/shared', async original => ({
  ...(await original<typeof import('@hikarinagi/shared')>()),
  envFingerprint: probe.fingerprint,
}))
vi.mock('@vueuse/core', async original => ({
  ...(await original<typeof import('@vueuse/core')>()),
  useFetch: nuxt.useFetch,
}))

const ENV = 'Qm9vdHN0cmFwX2VudjAxMg'

describe('environment header on client requests', () => {
  let idle: Array<() => void>

  async function load() {
    const { attachEnv } = await import('../../app/utils/api/env')
    return (headers = new Headers()) => {
      attachEnv({ options: { headers } })
      return headers.get('x-hikari-env')
    }
  }

  beforeEach(() => {
    vi.resetModules()
    probe.fingerprint.mockReset()
    idle = []
    vi.stubGlobal('requestIdleCallback', (run: () => void) => {
      idle.push(run)
      return idle.length
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('sends nothing until the value is ready and computes it once, in idle time', async () => {
    const send = await load()
    probe.fingerprint.mockResolvedValue(ENV)

    expect(send()).toBeNull()
    expect(send()).toBeNull()
    expect(idle).toHaveLength(1)
    expect(probe.fingerprint).not.toHaveBeenCalled()

    idle[0]!()
    await vi.waitFor(() => expect(send()).toBe(ENV))

    expect(send()).toBe(ENV)
    expect(probe.fingerprint).toHaveBeenCalledTimes(1)
    expect(idle).toHaveLength(1)
  })

  it('keeps the headers the request already carries', async () => {
    const send = await load()
    probe.fingerprint.mockResolvedValue(ENV)
    send()
    idle[0]!()
    await vi.waitFor(() => expect(send()).toBe(ENV))

    const headers = new Headers({ 'x-hikari-challenge-capable': '1' })
    send(headers)

    expect(Object.fromEntries(headers)).toEqual({
      'x-hikari-challenge-capable': '1',
      'x-hikari-env': ENV,
    })
  })

  it('never sends one, never fails the request and never retries when the computation throws', async () => {
    const send = await load()
    probe.fingerprint.mockRejectedValue(new Error('no subtle crypto'))

    expect(send()).toBeNull()
    idle[0]!()
    await vi.waitFor(() => expect(probe.fingerprint).toHaveBeenCalledTimes(1))
    await new Promise(resolve => setTimeout(resolve, 0))

    expect(send()).toBeNull()
    expect(send()).toBeNull()
    expect(idle).toHaveLength(1)
    expect(probe.fingerprint).toHaveBeenCalledTimes(1)
  })

  it('does nothing on the server', async () => {
    const { attachEnv } = await import('../../app/utils/api/env?server')
    probe.fingerprint.mockResolvedValue(ENV)
    const headers = new Headers()

    attachEnv({ options: { headers } })
    attachEnv({ options: { headers } })

    expect(headers.get('x-hikari-env')).toBeNull()
    expect(idle).toHaveLength(0)
    expect(probe.fingerprint).not.toHaveBeenCalled()
  })
})

describe('environment header wiring', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('is attached by the raw fetcher hikariRequest uses in the browser', async () => {
    const create = vi.fn((options: Record<string, unknown>) => options)
    vi.stubGlobal('defineNuxtPlugin', (plugin: unknown) => plugin)
    vi.stubGlobal('useRuntimeConfig', () => ({ public: { apiBase: '/api/v3' } }))
    vi.stubGlobal('$fetch', { create })
    const { default: plugin } = (await import('../../app/plugins/hikari-fetch')) as unknown as {
      default: { setup: () => unknown }
    }
    const { attachEnv } = await import('../../app/utils/api/env')

    plugin.setup()

    expect(create).toHaveBeenCalledWith(expect.objectContaining({ onRequest: attachEnv }))
  })

  it.each(['/api/pages/galgames/1', '/api/v3/user/me'])(
    'is attached by useHikariApiData for %s',
    async url => {
      nuxt.useFetch.mockClear()
      vi.stubGlobal('useRuntimeConfig', () => ({ public: { apiBase: '/api/v3' } }))
      vi.stubGlobal('usePromoPreview', () => ({ value: null }))
      const { useHikariApiData } = await import('../../app/composables/useHikariApiData')
      const { attachEnv } = await import('../../app/utils/api/env')

      useHikariApiData(url as never)

      expect(nuxt.useFetch).toHaveBeenCalledWith(
        expect.any(Function),
        expect.objectContaining({ onRequest: attachEnv }),
      )
    },
  )
})
