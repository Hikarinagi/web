import { Form } from '@hina-ui/vue'
import { flushPromises, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import AppealForm from '../../../app/components/space/setting/enforcement/AppealForm.vue'

describe('SpaceSettingEnforcementAppealForm', () => {
  const request = vi.fn()

  beforeEach(() => {
    request.mockReset().mockResolvedValue({ id: 5 })
    vi.stubGlobal('hikariRequest', request)
  })

  afterEach(() => vi.unstubAllGlobals())

  function render() {
    return mount(AppealForm, { props: { enforcementId: 30 } })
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

  it('files the appeal against the enforcement and tells the card', async () => {
    const wrapper = render()
    await wrapper.get('textarea').setValue('  这是原创的游戏评测  ')
    await submit(wrapper)

    expect(request).toHaveBeenCalledExactlyOnceWith('/api/v3/appeals', {
      method: 'POST',
      body: { enforcement_id: 30, reason: '这是原创的游戏评测' },
    })
    expect(wrapper.emitted('submitted')).toHaveLength(1)
    wrapper.unmount()
  })

  it('tells the card nothing when the appeal is refused', async () => {
    request.mockRejectedValue(new Error('refused'))
    const wrapper = render()
    await wrapper.get('textarea').setValue('请复核')
    await submit(wrapper)

    expect(wrapper.emitted('submitted')).toBeUndefined()
    wrapper.unmount()
  })

  it('lets the writer give up', async () => {
    const wrapper = render()
    const cancel = wrapper.findAll('button').find(node => node.text() === '取消')!
    await cancel.trigger('click')
    expect(wrapper.emitted('cancel')).toHaveLength(1)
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
