import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, onUnmounted } from 'vue'
import TabPage from '~/components/creator/shell/TabPage.vue'
import { useCreatorTabsStore } from '~/stores/creator-tabs'

describe('creator tab page', () => {
  const current = shallowRef({ fullPath: '/' })
  let path = '/'
  vi.stubGlobal('useRouter', () => ({ currentRoute: current }))
  vi.stubGlobal('useRoute', () => ({ path }))
  vi.stubGlobal('useCreatorTabsStore', useCreatorTabsStore)

  const open = (store: ReturnType<typeof useCreatorTabsStore>, to: string, title: string) => {
    current.value = { fullPath: to }
    store.visit(to, title, '')
    path = to
    const gone = vi.fn()
    const Page = defineComponent({
      setup() {
        onUnmounted(gone)
        return () => h('p', title)
      },
    })
    return { gone, wrapper: mount(TabPage, { slots: { default: () => h(Page) } }) }
  }

  beforeEach(() => {
    sessionStorage.clear()
    setActivePinia(createPinia())
    current.value = { fullPath: '/' }
    path = '/'
  })

  it('unmounts the page of a closed tab and leaves the pages of other tabs alone', async () => {
    const store = useCreatorTabsStore()
    const edit = open(store, '/entries/1/edit', '编辑条目')
    const changes = open(store, '/create/wiki/changes?f=mine', '我的修改')
    expect(changes.wrapper.text()).toBe('我的修改')

    store.close([store.activeId])
    await nextTick()
    expect(changes.gone).toHaveBeenCalledTimes(1)
    expect(changes.wrapper.text()).toBe('')
    expect(edit.gone).not.toHaveBeenCalled()
    expect(edit.wrapper.text()).toBe('编辑条目')
  })

  it('keeps the page of a closed tab unmounted after the content opens again in a new page', async () => {
    const store = useCreatorTabsStore()
    const first = open(store, '/create/wiki/changes?f=mine', '我的修改')
    store.close([store.activeId])
    await nextTick()

    const second = open(store, '/create/wiki/changes', '全部修改')
    await nextTick()
    expect(first.wrapper.text()).toBe('')
    expect(second.wrapper.text()).toBe('全部修改')
    expect(second.gone).not.toHaveBeenCalled()
  })
})
