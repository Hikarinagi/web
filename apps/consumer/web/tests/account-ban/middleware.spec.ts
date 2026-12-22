import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuthStore } from '../../app/stores/auth'
import type { CurrentUser } from '../../app/types/auth'

const user = (status: CurrentUser['status']) => ({ id: 4, status }) as CurrentUser

describe('the account ban middleware', () => {
  const navigate = vi.fn((path: string, options: unknown) => ({ path, options }))
  let run: (to: { path: string }) => unknown

  beforeEach(async () => {
    vi.stubGlobal('defineNuxtRouteMiddleware', (middleware: unknown) => middleware)
    vi.stubGlobal('useApm', () => ({ identify: () => undefined }))
    vi.stubGlobal('useAuthStore', useAuthStore)
    vi.stubGlobal('navigateTo', navigate)
    navigate.mockClear()
    setActivePinia(createPinia())
    run = (await import('../../app/middleware/account-ban.global')).default as unknown as typeof run
  })

  afterEach(() => vi.unstubAllGlobals())

  it.each(['/', '/setting', '/setting/account', '/galgames/7', '/login', '/messages'])(
    'turns a banned account away from %s before the page is set up',
    path => {
      useAuthStore().setUser(user('BANNED'))

      expect(run({ path })).toEqual({
        path: '/setting/enforcement',
        options: { replace: true },
      })
    },
  )

  it('leaves a banned account on the page it may use', () => {
    useAuthStore().setUser(user('BANNED'))

    expect(run({ path: '/setting/enforcement' })).toBeUndefined()
    expect(navigate).not.toHaveBeenCalled()
  })

  it.each([user('ACTIVE'), null])('leaves everyone else alone', current => {
    useAuthStore().setUser(current)

    expect(run({ path: '/' })).toBeUndefined()
    expect(navigate).not.toHaveBeenCalled()
  })

  it('does not hold a page back while the account is not read yet', () => {
    expect(useAuthStore().loaded).toBe(false)
    expect(run({ path: '/' })).toBeUndefined()
  })

  it('lets the account go where it likes again once it signed out', () => {
    const auth = useAuthStore()
    auth.setUser(user('BANNED'))
    auth.setUser(null)

    expect(run({ path: '/' })).toBeUndefined()
    expect(navigate).not.toHaveBeenCalled()
  })
})

describe('the account read in the browser when the server could not', () => {
  const replace = vi.fn(() => Promise.resolve())
  const request = vi.fn()

  async function start() {
    let ready: () => unknown = () => undefined
    vi.stubGlobal('defineNuxtPlugin', (plugin: unknown) => plugin)
    vi.stubGlobal('useAuthStore', useAuthStore)
    vi.stubGlobal('useRouter', () => ({ replace }))
    vi.stubGlobal('hikariRequest', request)
    vi.stubGlobal('onNuxtReady', (callback: () => unknown) => (ready = callback))
    const plugin = (await import('../../app/plugins/auth-init.client')).default as unknown as {
      setup(): void
    }
    plugin.setup()
    await ready()
  }

  beforeEach(() => {
    vi.stubGlobal('useApm', () => ({ identify: () => undefined }))
    replace.mockClear()
    request.mockReset()
    setActivePinia(createPinia())
  })

  afterEach(() => vi.unstubAllGlobals())

  it('sends a banned account to its page', async () => {
    request.mockResolvedValue(user('BANNED'))
    await start()

    expect(request).toHaveBeenCalledExactlyOnceWith('/api/v3/user/me', { toast: false })
    expect(replace).toHaveBeenCalledExactlyOnceWith('/setting/enforcement')
  })

  it('leaves everyone else where they are', async () => {
    request.mockResolvedValue(user('ACTIVE'))
    await start()

    expect(replace).not.toHaveBeenCalled()
  })

  it('asks nothing when the server already read the account', async () => {
    useAuthStore().setUser(user('ACTIVE'))
    await start()

    expect(request).not.toHaveBeenCalled()
    expect(replace).not.toHaveBeenCalled()
  })
})
