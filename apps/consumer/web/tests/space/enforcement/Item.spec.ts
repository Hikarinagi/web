import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Item from '../../../app/components/space/setting/enforcement/Item.vue'
import type { EnforcementPageData } from '../../../server/api/pages/setting/enforcement.get'

type Enforcement = EnforcementPageData['list']['items'][number]

function enforcement(fields: Partial<Enforcement> = {}): Enforcement {
  return {
    id: 30,
    action: 'VOID',
    target_type: 'post',
    target_id: '42',
    target_title: '春日游记',
    target_work: null,
    cover: null,
    link: { kind: 'post', id: 42, parent_id: null, comment_id: null },
    reasons: ['含有广告链接'],
    created_at: '2026-12-01T04:00:00.000Z',
    expires_at: null,
    revoked_at: null,
    active: true,
    appealable: true,
    appeal: null,
    ...fields,
  } as Enforcement
}

function render(item: Enforcement, banned = false) {
  return mount(Item, {
    props: { item, userId: 4, banned },
    global: { stubs: { HikariImage: true } },
  })
}

const buttons = (wrapper: ReturnType<typeof render>) =>
  wrapper.findAll('a, button').map(node => node.text())

describe('SpaceSettingEnforcementItem', () => {
  it('shows what was rejected, links to it, gives the reason, and offers to fix it before appealing', () => {
    const wrapper = render(enforcement())

    expect(wrapper.text()).toContain('未通过审核')
    expect(wrapper.text()).toContain('图文')
    expect(wrapper.text()).toContain('2026 年 12 月 1 日')
    expect(wrapper.get('a[href="/posts/42"]').text()).toBe('春日游记')
    expect(wrapper.text()).toContain('原因：含有广告链接')
    expect(wrapper.text()).toContain('修改后重新提交审核，通过后会自动恢复显示')
    expect(wrapper.get('a[href="/posts/42/edit"]').text()).toBe('去修改')
    expect(buttons(wrapper)).toContain('申诉')
  })

  it('offers only an appeal for a takedown, since editing does not bring it back', () => {
    const wrapper = render(enforcement({ action: 'REMOVE' }))

    expect(wrapper.text()).toContain('已下架')
    expect(wrapper.find('a[href="/posts/42/edit"]').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('修改后重新提交')
    expect(buttons(wrapper)).toContain('申诉')
  })

  it('asks the list to open the appeal dialog', async () => {
    const wrapper = render(enforcement({ action: 'REMOVE' }))
    await wrapper
      .findAll('button')
      .find(node => node.text() === '申诉')!
      .trigger('click')

    expect(wrapper.emitted('appeal')).toHaveLength(1)
  })

  it('shows the appeal and its result in place of the actions, and when the content came back', () => {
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

    expect(wrapper.text()).toContain('已恢复')
    expect(wrapper.text()).toContain('申诉已通过')
    expect(wrapper.text()).toContain('管理员回复：复核后恢复')
    expect(wrapper.text()).toContain('已于 2026 年 12 月 3 日恢复显示')
    expect(buttons(wrapper)).not.toContain('申诉')
    expect(buttons(wrapper)).not.toContain('去修改')
  })

  it('names a rating by its work, links to the rating page, and shows its short review', () => {
    const wrapper = render(
      enforcement({
        target_type: 'galgame_rate',
        target_id: '50',
        target_title: '剧情后半段节奏太慢',
        target_work: '白色相簿2',
        link: { kind: 'galgame_rate', id: 50, parent_id: 7, comment_id: null },
      }),
    )

    expect(wrapper.get('a[href="/galgames/7/rates/50"]').text()).toBe('你给《白色相簿2》的评分')
    expect(wrapper.text()).toContain('剧情后半段节奏太慢')
  })

  it('offers a banned account the appeal alone, and no page it cannot open', () => {
    const wrapper = render(enforcement(), true)

    expect(wrapper.text()).toContain('春日游记')
    expect(wrapper.find('a').exists()).toBe(false)
    expect(buttons(wrapper)).toEqual(['申诉'])
    expect(wrapper.text()).not.toContain('修改后重新提交')
  })

  it('tells a banned account the answer to its appeal comes to this page', () => {
    const appeal = {
      status: 'PENDING' as const,
      decision_note: null,
      created_at: '2026-12-02T00:00:00.000Z',
      decided_at: null,
    }

    expect(render(enforcement({ appealable: false, appeal }), true).text()).toContain(
      '结果会显示在此页面',
    )
    expect(render(enforcement({ appealable: false, appeal })).text()).toContain(
      '结果会通过站内信通知你',
    )
  })

  it('says when an expired restriction on the account ended', () => {
    const wrapper = render(
      enforcement({
        action: 'RESTRICT',
        target_type: null,
        target_id: null,
        target_title: null,
        link: null,
        expires_at: '2026-12-02T04:00:00.000Z',
        active: false,
        appealable: false,
      }),
    )

    expect(wrapper.text()).toContain('已解除')
    expect(wrapper.text()).toContain('你的账号已被限制')
    expect(wrapper.text()).toContain('已于 2026 年 12 月 2 日到期解除')
    expect(wrapper.find('a').exists()).toBe(false)
  })
})
