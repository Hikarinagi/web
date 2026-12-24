import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import WikiFieldImage from '../../app/components/wiki/field/Image.vue'
import { emptyValue } from '../../app/features/wiki/editor/draft'

const uploadImage = vi.hoisted(() => vi.fn())
vi.mock('../../app/components/media-library/lib/upload', async importOriginal => ({
  ...(await importOriginal<object>()),
  uploadImage,
}))

const media = (id: number, src: string) => ({
  id,
  src,
  width: 1280,
  height: 720,
  thumb_hash: null,
  sexual: 1,
  violence: 0,
})

describe('WikiFieldImage', () => {
  beforeEach(() => {
    uploadImage.mockReset()
  })

  it('replaces the image of a card where it stands, keeping its spoiler level', async () => {
    uploadImage.mockResolvedValue({ id: 9, src: 'images/new.webp', width: 640, height: 360 })
    const wrapper = mount(WikiFieldImage, {
      attachTo: document.body,
      props: {
        label: '示例 CG 与截图',
        card: true,
        rating: { sexual: 1, violence: 0 },
        modelValue: { ...emptyValue(), spoiler: 'MINOR', media: media(7, 'images/old.webp') },
      },
      global: { stubs: { HikariImage: true } },
    })
    expect(wrapper.text()).toContain('替换图片')
    const input = wrapper.get('input[type="file"]')
    Object.defineProperty(input.element, 'files', {
      value: [new File(['x'], 'new.png', { type: 'image/png' })],
      configurable: true,
    })
    await input.trigger('change')
    await flushPromises()
    expect(wrapper.emitted('update:modelValue')?.[0]?.[0]).toMatchObject({
      spoiler: 'MINOR',
      media: { id: 9, src: 'images/new.webp', sexual: null, violence: null },
    })
    wrapper.unmount()
  })
})
