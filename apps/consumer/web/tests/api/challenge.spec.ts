import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { i18n } from '../stubs/i18n'

const cap = vi.hoisted(() => ({
  endpoints: [] as string[],
  solve: vi.fn<() => Promise<{ success: boolean; token: string }>>(),
  remove: vi.fn(),
}))
const toast = vi.hoisted(() => ({
  loading: vi.fn(() => 'notice'),
  dismiss: vi.fn(),
  danger: vi.fn(),
}))

vi.mock('cap-widget', () => ({
  default: class {
    widget = { remove: cap.remove }
    solve = cap.solve
    constructor(config: { apiEndpoint: string }) {
      cap.endpoints.push(config.apiEndpoint)
    }
  },
}))

vi.mock('@hina-ui/vue', async original => ({
  ...(await original<typeof import('@hina-ui/vue')>()),
  toast,
}))

const ENDPOINT = 'https://www.example.test/_cap/site-key/'

function failure(code: string, message: string, challenge?: { endpoint: string }) {
  return Object.assign(new Error(`[POST] 403`), {
    status: 403,
    data: {
      success: false,
      error: { code, message, ...(challenge ? { challenge } : {}) },
      request_id: 'r1',
      timestamp: '2026-12-12T00:00:00.000Z',
    },
  })
}

const challenged = () =>
  failure('RISK_CHALLENGE_REQUIRED', '请先完成安全验证再继续操作', { endpoint: ENDPOINT })
const ok = (id: number) => ({ success: true, data: { id }, request_id: 'r2', timestamp: '' })

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<T>((done, fail) => {
    resolve = done
    reject = fail
  })
  return { promise, resolve, reject }
}

describe('hikariRequest under a risk challenge', () => {
  const fetch =
    vi.fn<(url: string, options: { headers?: Record<string, string> }) => Promise<unknown>>()

  function headersOf(call: number) {
    return fetch.mock.calls[call]?.[1].headers
  }

  async function load() {
    vi.resetModules()
    const { hikariRequest } = await import('../../app/utils/api/hikari-request')
    return hikariRequest as unknown as (
      url: string,
      options?: { method?: string; body?: unknown; headers?: Record<string, string> },
    ) => Promise<unknown>
  }

  beforeEach(() => {
    fetch.mockReset()
    cap.solve.mockReset()
    cap.remove.mockReset()
    cap.endpoints.length = 0
    toast.loading.mockClear()
    toast.dismiss.mockClear()
    toast.danger.mockClear()
    vi.stubGlobal('useNuxtApp', () => ({ $i18n: i18n.global, $hikariFetch: fetch }))
    vi.stubGlobal('useRuntimeConfig', () => ({ public: { apiBase: '/api/v3' } }))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('declares the capability on writes only', async () => {
    const request = await load()
    fetch.mockResolvedValue(ok(1))

    await request('/api/v3/posts/1')
    await request('/api/v3/posts', { method: 'post', headers: { 'x-trace': 'a' } })

    expect(headersOf(0)).toBeUndefined()
    expect(headersOf(1)).toEqual({ 'x-trace': 'a', 'x-hikari-challenge-capable': '1' })
    expect(cap.solve).not.toHaveBeenCalled()
    expect(toast.loading).not.toHaveBeenCalled()
  })

  it('solves out of sight and sends the same request once more with the token', async () => {
    const request = await load()
    fetch.mockRejectedValueOnce(challenged()).mockResolvedValueOnce(ok(7))
    cap.solve.mockResolvedValue({ success: true, token: 'token-1' })

    await expect(request('/api/v3/posts', { method: 'post', body: { a: 1 } })).resolves.toEqual({
      id: 7,
    })

    expect(cap.endpoints).toEqual([ENDPOINT])
    expect(fetch).toHaveBeenCalledTimes(2)
    expect(fetch.mock.calls[1]?.[0]).toBe(fetch.mock.calls[0]?.[0])
    expect(fetch.mock.calls[1]?.[1]).toMatchObject({ method: 'POST', body: { a: 1 } })
    expect(headersOf(1)).toEqual({
      'x-hikari-challenge-capable': '1',
      'x-hikari-challenge': 'token-1',
    })
    expect(toast.loading).toHaveBeenCalledWith('正在进行安全验证')
    expect(toast.dismiss).toHaveBeenCalledWith('notice')
    expect(toast.danger).not.toHaveBeenCalled()
    expect(cap.remove).toHaveBeenCalledTimes(1)
    expect(window.CAP_CUSTOM_WASM_URL).toMatch(/cap_wasm_bg\.wasm$/)
    expect(window.CAP_CUSTOM_HASHWX_URL).toMatch(/hashwx\.wasm$/)
    expect(window.CAP_PAKO_URL).toMatch(/pako_inflate\.min\.js$/)
    expect(
      [window.CAP_CUSTOM_WASM_URL, window.CAP_CUSTOM_HASHWX_URL, window.CAP_PAKO_URL].some(url =>
        url?.includes('jsdelivr'),
      ),
    ).toBe(false)
  })

  it('lets concurrent challenged requests share one solve, with only one of them spending the token', async () => {
    const request = await load()
    const solving = deferred<{ success: boolean; token: string }>()
    const owner = deferred<unknown>()
    cap.solve.mockReturnValue(solving.promise)
    fetch
      .mockRejectedValueOnce(challenged())
      .mockRejectedValueOnce(challenged())
      .mockRejectedValueOnce(challenged())
      .mockReturnValueOnce(owner.promise as Promise<unknown>)
      .mockResolvedValueOnce(ok(2))
      .mockResolvedValueOnce(ok(3))

    const results = Promise.all([
      request('/api/v3/a', { method: 'post' }),
      request('/api/v3/b', { method: 'post' }),
      request('/api/v3/c', { method: 'post' }),
    ])
    await vi.waitFor(() => expect(cap.solve).toHaveBeenCalledTimes(1))
    solving.resolve({ success: true, token: 'shared' })
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(4))
    await new Promise(resolve => setTimeout(resolve, 10))
    expect(fetch).toHaveBeenCalledTimes(4)

    owner.resolve(ok(1))

    await expect(results).resolves.toEqual([{ id: 1 }, { id: 2 }, { id: 3 }])
    expect(cap.endpoints).toHaveLength(1)
    expect(toast.loading).toHaveBeenCalledTimes(1)
    const tokens = fetch.mock.calls.map(([, options]) => options.headers?.['x-hikari-challenge'])
    expect(tokens).toEqual([undefined, undefined, undefined, 'shared', undefined, undefined])
    expect(fetch.mock.calls.slice(3).map(([url]) => url)).toEqual(['/a', '/b', '/c'])
  })

  it('reports the challenge like any other failure when the solve fails, without sending again', async () => {
    const request = await load()
    fetch.mockRejectedValueOnce(challenged())
    cap.solve.mockRejectedValue(Object.assign(new Error('blocked'), { code: 'network_error' }))

    await expect(request('/api/v3/posts', { method: 'post' })).rejects.toMatchObject({
      code: 'RISK_CHALLENGE_REQUIRED',
    })

    expect(fetch).toHaveBeenCalledTimes(1)
    expect(toast.dismiss).toHaveBeenCalledWith('notice')
    expect(cap.remove).toHaveBeenCalledTimes(1)
    expect(toast.danger).toHaveBeenCalledWith('请先完成安全验证再继续操作', {
      description: undefined,
    })
  })

  it('gives up a solve after 30 seconds and reports the challenge without sending again', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    try {
      const request = await load()
      fetch.mockRejectedValueOnce(challenged())
      cap.solve.mockReturnValue(new Promise(() => {}))
      let settled = false

      const result = request('/api/v3/posts', { method: 'post' }).finally(() => {
        settled = true
      })
      const outcome = expect(result).rejects.toMatchObject({ code: 'RISK_CHALLENGE_REQUIRED' })
      await vi.waitFor(() => expect(cap.solve).toHaveBeenCalledTimes(1), { interval: 0 })
      await vi.advanceTimersByTimeAsync(29_999)
      expect(settled).toBe(false)
      expect(toast.dismiss).not.toHaveBeenCalled()

      await vi.advanceTimersByTimeAsync(1)
      await outcome

      expect(fetch).toHaveBeenCalledTimes(1)
      expect(cap.remove).toHaveBeenCalledTimes(1)
      expect(toast.dismiss).toHaveBeenCalledWith('notice')
      expect(toast.danger).toHaveBeenCalledWith('请先完成安全验证再继续操作', {
        description: undefined,
      })
    } finally {
      vi.useRealTimers()
    }
  })

  it('does not let waiting requests retry when the shared solve failed', async () => {
    const request = await load()
    const solving = deferred<{ success: boolean; token: string }>()
    cap.solve.mockReturnValue(solving.promise)
    fetch.mockRejectedValueOnce(challenged()).mockRejectedValueOnce(challenged())

    const results = Promise.allSettled([
      request('/api/v3/a', { method: 'post' }),
      request('/api/v3/b', { method: 'post' }),
    ])
    await vi.waitFor(() => expect(cap.solve).toHaveBeenCalledTimes(1))
    solving.reject(new Error('blocked'))

    const settled = await results
    expect(settled.map(result => result.status)).toEqual(['rejected', 'rejected'])
    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it('stops after one retry when the retry is challenged again', async () => {
    const request = await load()
    fetch.mockRejectedValueOnce(challenged()).mockRejectedValueOnce(challenged())
    cap.solve.mockResolvedValue({ success: true, token: 'stale' })

    await expect(request('/api/v3/posts', { method: 'post' })).rejects.toMatchObject({
      code: 'RISK_CHALLENGE_REQUIRED',
    })

    expect(fetch).toHaveBeenCalledTimes(2)
    expect(cap.solve).toHaveBeenCalledTimes(1)
    expect(toast.danger).toHaveBeenCalledTimes(1)
  })

  it('shows a refusal as it is and never solves for it', async () => {
    const request = await load()
    fetch.mockRejectedValueOnce(failure('RISK_DENIED', '操作存在异常，已被暂时限制'))

    await expect(request('/api/v3/posts', { method: 'post' })).rejects.toMatchObject({
      code: 'RISK_DENIED',
    })

    expect(fetch).toHaveBeenCalledTimes(1)
    expect(cap.solve).not.toHaveBeenCalled()
    expect(toast.danger).toHaveBeenCalledWith('操作存在异常，已被暂时限制', {
      description: undefined,
    })
  })

  it('never solves for a request that did not declare the capability, the path server rendering takes', async () => {
    const request = await load()
    fetch.mockRejectedValueOnce(challenged())

    await expect(request('/api/v3/posts/1')).rejects.toMatchObject({
      code: 'RISK_CHALLENGE_REQUIRED',
    })

    expect(fetch).toHaveBeenCalledTimes(1)
    expect(headersOf(0)).toBeUndefined()
    expect(cap.solve).not.toHaveBeenCalled()
    expect(toast.loading).not.toHaveBeenCalled()
  })
})

describe('Cap solver files', () => {
  it('are the WebAssembly release the installed widget asks for', () => {
    const require = createRequire(import.meta.url)
    const source = readFileSync(require.resolve('cap-widget/src/cap.js'), 'utf8')
    const wanted = /const WASM_VERSION = "([^"]+)"/.exec(source)?.[1]
    const shipped = readFileSync(require.resolve('cap-widget'), 'utf8')

    expect(wanted).toBe((require('@cap.js/wasm/package.json') as { version: string }).version)
    expect(shipped).toContain(`"${wanted}"`)
  })
})
