import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import AppHeader from '../../app/components/layout/AppHeader.vue'
import { useAuthStore } from '../../app/stores/auth'
import type { CurrentUser } from '../../app/types/auth'

const PARTS = [
  'LayoutHeaderMobileMenu',
  'LayoutHeaderDesktopNav',
  'LayoutHeaderSearch',
  'LayoutHeaderNotificationBell',
  'LayoutHeaderUserMenu',
  'ThemeToggle',
]

const part = (name: string) =>
  defineComponent({ name, setup: () => () => h('div', { 'data-part': name }) })

describe('the page header', () => {
  const openLogout = vi.fn()

  beforeEach(() => {
    vi.stubGlobal('useApm', () => ({ identify: () => undefined }))
    vi.stubGlobal('useAuthStore', useAuthStore)
    vi.stubGlobal('useRoute', () => ({ path: '/setting/enforcement', fullPath: '/', query: {} }))
    vi.stubGlobal('useRouter', () => ({ back: vi.fn() }))
    vi.stubGlobal('useAuthReturn', () => ({ loginTo: '/login', registerTo: '/register' }))
    vi.stubGlobal('useAuthGate', () => ({ toLogin: vi.fn() }))
    vi.stubGlobal('useLogout', () => ({ open: openLogout, pending: ref(false) }))
    vi.stubGlobal('useState', () => ref('处理与申诉'))
    vi.stubGlobal('usePromoPreview', () => ref(null))
    vi.stubGlobal('useHikariApiData', () => ({ data: ref(null) }))
    vi.stubGlobal('useHeaderNav', () => ref([]))
    vi.stubGlobal('onNuxtReady', () => undefined)
    openLogout.mockClear()
    setActivePinia(createPinia())
  })

  afterEach(() => vi.unstubAllGlobals())

  function render(status: CurrentUser['status'] | null) {
    useAuthStore().setUser(status && ({ id: 4, status } as CurrentUser))
    return mount(AppHeader, {
      global: {
        components: Object.fromEntries(PARTS.map(name => [name, part(name)])),
        stubs: { HikariImage: true },
      },
    })
  }

  const parts = (wrapper: ReturnType<typeof render>) =>
    wrapper.findAll('[data-part]').map(node => node.attributes('data-part'))

  it('leaves a banned account the logo, the theme and the way out', async () => {
    const wrapper = render('BANNED')
    await wrapper.vm.$nextTick()

    expect(parts(wrapper)).toEqual(['ThemeToggle'])
    expect(wrapper.findAll('a').map(node => node.attributes('href'))).toEqual(['/'])
    expect(wrapper.findAll('button').map(node => node.text())).toEqual(['退出登录'])

    await wrapper.get('button').trigger('click')
    expect(openLogout).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('keeps everything for an account in good standing', () => {
    const wrapper = render('ACTIVE')

    expect(parts(wrapper).sort()).toEqual(PARTS.filter(name => name !== 'ThemeToggle').sort())
    expect(wrapper.text()).not.toContain('退出登录')
    wrapper.unmount()
  })

  it('offers a guest the search, the theme and the sign-in', () => {
    const wrapper = render(null)

    expect(parts(wrapper)).toEqual(expect.arrayContaining(['LayoutHeaderSearch', 'ThemeToggle']))
    expect(parts(wrapper)).not.toContain('LayoutHeaderUserMenu')
    expect(wrapper.find('a[href="/login"]').exists()).toBe(true)
    wrapper.unmount()
  })
})
