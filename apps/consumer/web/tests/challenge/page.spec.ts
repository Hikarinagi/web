import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, reactive } from 'vue'
import App from '../../app/app.vue'
import ChallengePage from '../../app/pages/challenge/app.vue'
import { useAuthStore } from '../../app/stores/auth'
import type { CurrentUser } from '../../app/types/auth'

const backend = vi.hoisted(() => ({ fetchBackendData: vi.fn(), isBackendApiError: () => false }))
const progress = vi.hoisted(() => ({ configure: vi.fn(), start: vi.fn(), done: vi.fn() }))

vi.mock('../../server/utils/backend-api', () => backend)
vi.mock('../../server/utils/backend-request', () => ({ hasSessionCookies: () => true }))
vi.mock('@bprogress/core', () => ({ BProgress: progress }))
vi.mock('../../app/provider.vue', () => ({
  default: defineComponent({ setup: () => () => h('div', { 'data-part': 'provider' }) }),
}))

interface ChallengeMeta {
  layout: unknown
  middleware: (to: { query: Record<string, unknown>; meta: Record<string, unknown> }) => void
}

const part = (name: string) =>
  defineComponent({ setup: () => () => h('div', { 'data-part': name }) })
const slotted = defineComponent({
  setup:
    (_, { slots }) =>
    () =>
      slots.default?.(),
})

describe('the challenge page', () => {
  const route = reactive({
    meta: {} as Record<string, unknown>,
    path: '/',
    query: {} as Record<string, unknown>,
  })
  const pageMeta = vi.fn<(meta: ChallengeMeta) => void>()
  const seo = vi.fn()

  function openPage(query: Record<string, unknown> = {}) {
    route.query = query
    const wrapper = mount(ChallengePage, {
      global: {
        stubs: {
          ChallengeSolver: { props: ['endpoint'], template: '<i :data-endpoint="endpoint" />' },
        },
      },
    })
    const meta = pageMeta.mock.calls.at(-1)?.[0] as ChallengeMeta
    route.meta = { layout: meta.layout }
    return { wrapper, meta }
  }

  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubGlobal('definePageMeta', pageMeta)
    vi.stubGlobal('defineNuxtPlugin', (plugin: unknown) => plugin)
    vi.stubGlobal('useRoute', () => route)
    vi.stubGlobal('useHikariSeoMeta', seo)
    vi.stubGlobal('useHead', vi.fn())
    vi.stubGlobal('useApm', () => ({ identify: () => undefined }))
    vi.stubGlobal('useAuthStore', useAuthStore)
    route.meta = {}
    route.query = {}
    setActivePinia(createPinia())
  })

  afterEach(() => vi.unstubAllGlobals())

  it('is kept out of search engines and passes on the one address it was given', () => {
    const { wrapper } = openPage({ endpoint: 'https://www.example.test/_cap/k/' })

    expect(seo).toHaveBeenCalledExactlyOnceWith({ title: '安全验证', noindex: true })
    expect(wrapper.get('i').attributes('data-endpoint')).toBe('https://www.example.test/_cap/k/')
    wrapper.unmount()
  })

  it.each([
    ['dark', 'dark'],
    ['light', 'light'],
    ['pink', undefined],
    [undefined, undefined],
  ])('forces the colours the app asks for, %s', (theme, colorMode) => {
    const { wrapper, meta } = openPage()
    const to = { query: { theme }, meta: {} as Record<string, unknown> }
    meta.middleware(to)

    expect(to.meta.colorMode).toBe(colorMode)
    wrapper.unmount()
  })

  describe('and the site around it', () => {
    function openSite() {
      vi.stubGlobal('useLocaleRoot', () => undefined)
      vi.stubGlobal('useCreatorTabsStore', () => ({ pageKey: (path: string) => path }))
      vi.stubGlobal('useSchemaOrg', vi.fn())
      vi.stubGlobal('defineWebSite', vi.fn())
      vi.stubGlobal('defineSearchAction', vi.fn())
      const wrapper = mount(App, {
        global: {
          components: {
            NuxtErrorBoundary: slotted,
            ErrorRecoverableGuard: slotted,
            NuxtLayout: slotted,
            ClientOnly: slotted,
            NuxtPage: part('page'),
            MediaLibrary: part('media'),
            LazyMascotWidget: part('mascot'),
          },
        },
      })
      const parts = wrapper.findAll('[data-part]').map(node => node.attributes('data-part'))
      wrapper.unmount()
      return parts
    }

    it('shows the page alone, without dialogs, floating buttons or the mascot', () => {
      openPage().wrapper.unmount()

      expect(openSite()).toEqual(['page'])
    })

    it('leaves every other page as it was', () => {
      expect(openSite()).toEqual(['provider', 'page', 'media', 'mascot'])
    })
  })

  describe('and the session', () => {
    async function start() {
      vi.stubGlobal('useRequestEvent', () => ({}))
      const { default: plugin } =
        (await import('../../app/plugins/auth-init.server')) as unknown as {
          default: { setup(): Promise<void> }
        }
      await plugin.setup()
    }

    it('is not read, so a banned visitor is not sent away and nothing connects', async () => {
      openPage().wrapper.unmount()
      await start()

      const auth = useAuthStore()
      expect(backend.fetchBackendData).not.toHaveBeenCalled()
      expect(auth.loaded).toBe(true)
      expect(auth.isAuthenticated).toBe(false)
      expect(auth.banned).toBe(false)
    })

    it('is still read on every other page', async () => {
      backend.fetchBackendData.mockResolvedValue({ id: 4, status: 'BANNED' } as CurrentUser)
      await start()

      expect(backend.fetchBackendData).toHaveBeenCalledExactlyOnceWith({}, '/api/v3/user/me')
      expect(useAuthStore().banned).toBe(true)
    })
  })

  describe('and the plugins that serve the site shell', () => {
    async function startProgress() {
      const hook = vi.fn()
      const { default: plugin } =
        (await import('../../app/plugins/bprogress.client')) as unknown as {
          default: (app: { hook: typeof hook }) => void
        }
      plugin({ hook })
      return hook
    }

    async function readConfig() {
      const fetch = vi.fn(() => Promise.resolve({ success: false }))
      vi.stubGlobal('useFeatureFlags', () => ({ value: {} }))
      vi.stubGlobal('useContentLimits', () => ({ value: null }))
      vi.stubGlobal('useRequestEvent', () => ({ $fetch: fetch }))
      const { default: plugin } =
        (await import('../../app/plugins/site-config.server')) as unknown as {
          default: { setup(): Promise<void> }
        }
      await plugin.setup()
      return fetch
    }

    it('stay out of it', async () => {
      openPage().wrapper.unmount()

      expect(await startProgress()).not.toHaveBeenCalled()
      expect(await readConfig()).not.toHaveBeenCalled()
    })

    it('still run on every other page', async () => {
      expect(await startProgress()).toHaveBeenCalledTimes(3)
      expect(await readConfig()).toHaveBeenCalledTimes(1)
    })
  })
})
