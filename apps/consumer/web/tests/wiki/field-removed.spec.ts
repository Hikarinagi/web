import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import WikiFieldRemoved from '../../app/components/wiki/field/Removed.vue'
import { emptyValue } from '../../app/features/wiki/editor/draft'

const media = {
  id: 7,
  src: 'images/old.webp',
  width: 1280,
  height: 720,
  thumb_hash: null,
  sexual: 0,
  violence: 0,
}

const render = (value: object, props: object = {}) =>
  mount(WikiFieldRemoved, {
    props: {
      item: { id: 9, state: 'removed', moved: null, value: { ...emptyValue(), ...value } } as never,
      definition: { property: 'media' in value ? 'SAMPLE_IMAGE' : 'ALIAS' } as never,
      type: 'GAME',
      label: '示例 CG 与截图',
      moved: null,
      ...props,
    },
    global: { stubs: { HikariImage: true } },
  })

describe('WikiFieldRemoved', () => {
  it('keeps showing the image that was removed, and puts it back in one click', async () => {
    const wrapper = render({ media }, { card: true })
    expect(wrapper.findComponent({ name: 'HikariImage' }).attributes('alt')).toBe('示例 CG 与截图')
    expect(wrapper.text()).toContain('已删除')
    expect(wrapper.text()).not.toContain('空')
    await wrapper.get('button').trigger('click')
    expect(wrapper.emitted('restore')).toHaveLength(1)
  })

  it('says where an image went when it was moved instead', () => {
    const wrapper = render({ media }, { moved: '別の版' })
    expect(wrapper.text()).toContain('別の版')
    expect(wrapper.text()).not.toContain('已删除')
  })

  it('strikes through a removed value that is text', () => {
    const wrapper = render({ text: 'つり乙' })
    expect(wrapper.find('hikari-image-stub').exists()).toBe(false)
    expect(wrapper.get('.line-through').text()).toBe('つり乙')
  })
})
