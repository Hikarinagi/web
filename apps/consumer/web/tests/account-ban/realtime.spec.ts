import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, type EffectScope } from 'vue'
import { useAuthStore } from '../../app/stores/auth'
import type { CurrentUser } from '../../app/types/auth'

const user = (status: CurrentUser['status']) => ({ id: 4, status }) as CurrentUser

describe('the realtime connection', () => {
  const connect = vi.fn()
  const disconnect = vi.fn()
  const ensureConnected = vi.fn()
  let scope: EffectScope

  beforeEach(() => {
    vi.stubGlobal('defineNuxtPlugin', (plugin: unknown) => plugin)
    vi.stubGlobal('useApm', () => ({ identify: () => undefined }))
    vi.stubGlobal('useAuthStore', useAuthStore)
    vi.stubGlobal('useRouter', () => ({ currentRoute: { value: { path: '/' } } }))
    vi.stubGlobal('useState', (_key: string, init: () => unknown) => ref(init()))
    vi.stubGlobal('useRealtime', () => ({
      connect,
      disconnect,
      ensureConnected,
      on: () => () => undefined,
    }))
    vi.clearAllMocks()
    setActivePinia(createPinia())
    scope = effectScope()
  })

  afterEach(() => {
    scope.stop()
    vi.unstubAllGlobals()
  })

  async function start() {
    const { default: plugin } = (await import('../../app/plugins/realtime.client')) as unknown as {
      default: () => void
    }
    scope.run(() => plugin())
    await nextTick()
  }

  it('opens for an account in good standing', async () => {
    useAuthStore().setUser(user('ACTIVE'))
    await start()

    expect(connect).toHaveBeenCalledTimes(1)
  })

  it('never opens for a banned account, not even when the tab comes back', async () => {
    useAuthStore().setUser(user('BANNED'))
    await start()
    window.dispatchEvent(new Event('offline'))
    await nextTick()
    window.dispatchEvent(new Event('online'))
    document.dispatchEvent(new Event('visibilitychange'))
    await nextTick()

    expect(connect).not.toHaveBeenCalled()
    expect(ensureConnected).not.toHaveBeenCalled()
  })

  it('closes when the account turns out to be banned', async () => {
    const auth = useAuthStore()
    auth.setUser(user('ACTIVE'))
    await start()
    auth.setUser(user('BANNED'))
    await nextTick()

    expect(disconnect).toHaveBeenCalledTimes(1)
  })
})
