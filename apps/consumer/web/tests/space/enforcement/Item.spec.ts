import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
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

const AppealForm = defineComponent({
  name: 'SpaceSettingEnforcementAppealForm',
  props: { enforcementId: Number },
  emits: ['submitted', 'cancel'],
  setup: () => () => h('form'),
})

function render(item: Enforcement) {
  return mount(Item, {
    props: { item, userId: 4 },
    global: {
      components: { SpaceSettingEnforcementAppealForm: AppealForm },
      stubs: { HikariImage: true },
    },
  })
}

const buttons = (wrapper: ReturnType<typeof render>) =>
  wrapper.findAll('a, button').map(node => node.text())

describe('SpaceSettingEnforcementItem', () => {
  it('shows what was rejected, links to it, gives the reason, and offers to fix it before appealing', () => {
    const wrapper = render(enforcement())

    expect(wrapper.text()).toContain('未通过审核')
    expect(wrapper.text()).toContain('图文')
    expect(wrapper.text()).toContain('处理于 2026 年 12 月 1 日')
    expect(wrapper.get('a[href="/posts/42"]').text()).toBe('春日游记')
    expect(wrapper.text()).toContain('原因：含有广告链接')
    expect(wrapper.text()).toContain('修改后重新提交，审核通过即可恢复')
    expect(wrapper.get('a[href="/posts/42/edit"]').text()).toBe('修改')
    expect(buttons(wrapper)).toContain('申诉')
  })

  it('offers only an appeal for a takedown, since editing does not bring it back', () => {
    const wrapper = render(enforcement({ action: 'REMOVE' }))

    expect(wrapper.text()).toContain('已撤下')
    expect(wrapper.find('a[href="/posts/42/edit"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('认为处理有误，可以申诉，每条只能申诉一次')
  })

  it('opens the appeal form in place and tells the list once it is filed', async () => {
    const wrapper = render(enforcement({ action: 'REMOVE' }))
    await wrapper
      .findAll('button')
      .find(node => node.text() === '申诉')!
      .trigger('click')

    const form = wrapper.getComponent(AppealForm)
    expect(form.props('enforcementId')).toBe(30)
    form.vm.$emit('submitted')
    expect(wrapper.emitted('appealed')).toHaveLength(1)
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
    expect(wrapper.text()).toContain('申诉成立')
    expect(wrapper.text()).toContain('管理员回复：复核后恢复')
    expect(wrapper.text()).toContain('已于 2026 年 12 月 3 日恢复')
    expect(buttons(wrapper)).not.toContain('申诉')
    expect(buttons(wrapper)).not.toContain('修改')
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

    expect(wrapper.text()).toContain('已到期')
    expect(wrapper.text()).toContain('你的账号被限制使用部分功能')
    expect(wrapper.text()).toContain('已于 2026 年 12 月 2 日到期')
    expect(wrapper.find('a').exists()).toBe(false)
  })
})
