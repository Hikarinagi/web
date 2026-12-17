import { Form } from '@hina-ui/vue'
import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import AppealDialog from '../../../app/components/space/setting/enforcement/AppealDialog.vue'

const HnDialog = defineComponent({
  setup:
    (_, { slots }) =>
    () =>
      h('section', [slots.content?.(), slots.footer?.()]),
})

describe('SpaceSettingEnforcementAppealDialog', () => {
  const request = vi.fn()

  beforeEach(() => {
    request.mockReset().mockResolvedValue({ id: 5 })
    vi.stubGlobal('hikariRequest', request)
  })

  afterEach(() => vi.unstubAllGlobals())

  function render() {
    return mount(AppealDialog, {
      props: { open: true, enforcementId: 30 },
      global: { stubs: { HnDialog } },
    })
  }

  async function submit(wrapper: ReturnType<typeof render>) {
    await wrapper.getComponent(Form).vm.submit()
    await nextTick()
    await flushPromises()
  }

  it('asks for a reason before it files anything', async () => {
    const wrapper = render()
    await submit(wrapper)

    expect(request).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('请写明申诉理由')
    expect(wrapper.emitted('submitted')).toBeUndefined()
    wrapper.unmount()
  })

  it('files the appeal against the enforcement, then closes and tells the list', async () => {
    const wrapper = render()
    await wrapper.get('textarea').setValue('  这是原创的游戏评测  ')
    await submit(wrapper)

    expect(request).toHaveBeenCalledExactlyOnceWith('/api/v3/appeals', {
      method: 'POST',
      body: { enforcement_id: 30, reason: '这是原创的游戏评测' },
    })
    expect(wrapper.emitted('update:open')).toEqual([[false]])
    expect(wrapper.emitted('submitted')).toHaveLength(1)
    wrapper.unmount()
  })

  it('stays open and tells the list nothing when the appeal is refused', async () => {
    request.mockRejectedValue(new Error('refused'))
    const wrapper = render()
    await wrapper.get('textarea').setValue('请复核')
    await submit(wrapper)

    expect(wrapper.emitted('update:open')).toBeUndefined()
    expect(wrapper.emitted('submitted')).toBeUndefined()
    wrapper.unmount()
  })

  it('caps the reason at a thousand characters', async () => {
    const wrapper = render()
    await wrapper.get('textarea').setValue('长'.repeat(1001))
    await submit(wrapper)

    expect(request).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('申诉理由最多 1000 个字')
    wrapper.unmount()
  })
})
