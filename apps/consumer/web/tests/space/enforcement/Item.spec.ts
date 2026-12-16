import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Item from '../../../app/components/space/setting/enforcement/Item.vue'
import type { EnforcementPageData } from '../../../server/api/pages/setting/enforcement.get'

type Enforcement = EnforcementPageData['list']['items'][number]

function enforcement(fields: Partial<Enforcement> = {}): Enforcement {
  return {
    id: 30,
    action: 'REMOVE',
    target_type: 'post',
    target_id: '42',
    target_title: '春日游记',
    reasons: ['内容因举报被下架', '含有广告链接'],
    created_at: '2026-12-01T04:00:00.000Z',
    expires_at: null,
    active: true,
    appealable: true,
    appeal: null,
    ...fields,
  } as Enforcement
}

function render(item: Enforcement) {
  return mount(Item, { props: { item, userId: 4 } })
}

describe('SpaceSettingEnforcementItem', () => {
  it('names the action and the content, links to it, and lists every reason', () => {
    const wrapper = render(enforcement())

    expect(wrapper.text()).toContain('已撤下')
    expect(wrapper.text()).toContain('图文「春日游记」')
    expect(wrapper.get('a').attributes('href')).toBe('/posts/42')
    expect(wrapper.text()).toContain('内容因举报被下架')
    expect(wrapper.text()).toContain('含有广告链接')
    expect(wrapper.text()).toContain('2026 年 12 月 1 日')
    expect(wrapper.text()).toContain('生效中')
  })

  it('offers an appeal only on an appealable enforcement and asks the list to open it', async () => {
    const wrapper = render(enforcement())
    const button = wrapper.findAll('button').find(node => node.text() === '申诉')!
    await button.trigger('click')
    expect(wrapper.emitted('appeal')).toHaveLength(1)

    const closed = render(enforcement({ appealable: false }))
    expect(closed.findAll('button').some(node => node.text() === '申诉')).toBe(false)
  })

  it('shows the state of an appeal and the note of whoever decided it', () => {
    const wrapper = render(
      enforcement({
        active: false,
        appealable: false,
        appeal: {
          status: 'UPHELD',
          decision_note: '复核后恢复',
          created_at: '2026-12-02T00:00:00.000Z',
          decided_at: '2026-12-03T00:00:00.000Z',
        },
      }),
    )

    expect(wrapper.text()).toContain('已失效')
    expect(wrapper.text()).toContain('已通过')
    expect(wrapper.text()).toContain('处理说明：复核后恢复')
  })

  it('names an account enforcement without a link and shows how long it lasts', () => {
    const wrapper = render(
      enforcement({
        action: 'RESTRICT',
        target_type: null,
        target_id: null,
        target_title: null,
        reasons: ['注意言辞'],
        expires_at: '2026-12-20T04:00:00.000Z',
      }),
    )

    expect(wrapper.text()).toContain('限制')
    expect(wrapper.text()).toContain('账号')
    expect(wrapper.find('a').exists()).toBe(false)
    expect(wrapper.text()).toContain('有效期至')
    expect(wrapper.text()).toContain('2026 年 12 月 20 日')
  })

  it('names a comment by its excerpt without a link, since a comment has no page of its own', () => {
    const wrapper = render(
      enforcement({ action: 'VOID', target_type: 'comment', target_title: '好看' }),
    )

    expect(wrapper.text()).toContain('未通过审核')
    expect(wrapper.text()).toContain('评论「好看」')
    expect(wrapper.find('a').exists()).toBe(false)
  })
})
