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
    target_work: null,
    reasons: ['内容因举报被下架', '含有广告链接'],
    created_at: '2026-12-01T04:00:00.000Z',
    expires_at: null,
    revoked_at: null,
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
  it('says in one sentence what happened to which content, links to it, and gives the reasons', () => {
    const wrapper = render(enforcement())

    expect(wrapper.get('a').text()).toBe('图文「春日游记」已被撤下')
    expect(wrapper.get('a').attributes('href')).toBe('/posts/42')
    expect(wrapper.text()).toContain('原因：内容因举报被下架')
    expect(wrapper.text()).toContain('含有广告链接')
    expect(wrapper.text()).toContain('处理于 2026 年 12 月 1 日')
  })

  it('offers an appeal only on an appealable enforcement and asks the list to open it', async () => {
    const wrapper = render(enforcement())
    const button = wrapper.findAll('button').find(node => node.text() === '申诉')!
    await button.trigger('click')
    expect(wrapper.emitted('appeal')).toHaveLength(1)

    const closed = render(enforcement({ appealable: false }))
    expect(closed.findAll('button').some(node => node.text() === '申诉')).toBe(false)
  })

  it('shows the result of an appeal in place of the button, with the reply and when it was restored', () => {
    const wrapper = render(
      enforcement({
        active: false,
        appealable: false,
        revoked_at: '2026-12-03T00:00:00.000Z',
        appeal: {
          status: 'UPHELD',
          decision_note: '复核后恢复',
          created_at: '2026-12-02T00:00:00.000Z',
          decided_at: '2026-12-03T00:00:00.000Z',
        },
      }),
    )

    expect(wrapper.text()).toContain('申诉成立')
    expect(wrapper.text()).toContain('管理员回复：复核后恢复')
    expect(wrapper.text()).toContain('已于 2026 年 12 月 3 日恢复')
    expect(wrapper.findAll('button')).toHaveLength(0)
  })

  it('names an account enforcement without a link and says when it ends', () => {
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

    expect(wrapper.text()).toContain('账号被限制使用部分功能')
    expect(wrapper.find('a').exists()).toBe(false)
    expect(wrapper.text()).toContain('将于 2026 年 12 月 20 日解除')

    const ended = render(
      enforcement({
        action: 'WARN',
        target_type: null,
        target_id: null,
        target_title: null,
        expires_at: '2026-12-02T04:00:00.000Z',
        active: false,
      }),
    )
    expect(ended.text()).toContain('账号收到警告')
    expect(ended.text()).toContain('已于 2026 年 12 月 2 日到期解除')
  })

  it('names a rating by its work and a comment by its excerpt', () => {
    const rating = render(
      enforcement({ target_type: 'galgame_rate', target_title: '不错', target_work: '白色相簿2' }),
    )
    expect(rating.text()).toContain('你给《白色相簿2》的评分已被撤下')
    expect(rating.find('a').exists()).toBe(false)

    const comment = render(
      enforcement({ action: 'VOID', target_type: 'comment', target_title: '好看' }),
    )
    expect(comment.text()).toContain('评论「好看」未通过审核')
  })
})
