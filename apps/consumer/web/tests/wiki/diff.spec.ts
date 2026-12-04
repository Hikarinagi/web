import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'
import WikiDiffValue from '~/components/wiki/diff/Value.vue'
import { lineDiff } from '~/features/wiki/diff'

describe('lineDiff', () => {
  it('keeps the changed lines and one line on each side, counting the rest', () => {
    const before = ['一', '二', '三', '四', '五', '六'].join('\n')
    const after = ['一', '二', '三', '肆', '五', '六'].join('\n')
    expect(lineDiff(before, after)).toEqual([
      { kind: 'gap', count: 2 },
      { kind: 'same', text: '三' },
      { kind: 'removed', text: '四' },
      { kind: 'added', text: '肆' },
      { kind: 'same', text: '五' },
      { kind: 'gap', count: 1 },
    ])
  })

  it('treats a new text as added lines and ignores line ending styles', () => {
    expect(lineDiff('', '甲\r\n乙')).toEqual([
      { kind: 'added', text: '甲' },
      { kind: 'added', text: '乙' },
    ])
    expect(lineDiff('甲\r\n乙', '甲\n乙')).toEqual([{ kind: 'gap', count: 2 }])
  })
})

describe('WikiDiffValue', () => {
  const added = (type: 'BOOK' | 'PRODUCT') => {
    const wrapper = mount(WikiDiffValue, {
      props: {
        type,
        property: 'CREDIT',
        before: null,
        after: {
          id: 1,
          property: 'CREDIT',
          code: 'PUBLISHER',
          text: '集英社',
          status: 'ACTIVE',
          citations: [],
          media: null,
        } as never,
      },
      global: {
        components: {
          WikiDiffText: defineComponent({
            props: { before: String, after: String },
            setup: shown => () => h('span', shown.after),
          }),
        },
        stubs: { WikiDiffImages: true, WikiDiffLines: true, WikiDiffWithdrawal: true },
      },
    })
    const text = wrapper.text()
    wrapper.unmount()
    return text
  }

  it('names the role of a credit by the entry the change was made on', () => {
    expect(added('BOOK')).toBe('集英社（出版社）')
    expect(added('PRODUCT')).toBe('集英社（发行）')
  })
})
