import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Account from '../../../app/components/space/setting/enforcement/Account.vue'
import type { EnforcementPageData } from '../../../server/api/pages/setting/enforcement.get'

type AccountItem = NonNullable<EnforcementPageData['summary']['account']>

function ban(fields: Partial<AccountItem> = {}): AccountItem {
  return {
    id: 31,
    action: 'BAN',
    target_type: null,
    target_id: null,
    target_title: null,
    target_work: null,
    cover: null,
    link: null,
    reasons: [],
    created_at: '2026-12-01T04:00:00.000Z',
    expires_at: null,
    revoked_at: null,
    active: true,
    appealable: true,
    appeal: null,
    ...fields,
  } as AccountItem
}

const render = (item: AccountItem | null, banned = false) =>
  mount(Account, { props: { item, banned } })

describe('SpaceSettingEnforcementAccount', () => {
  it('says the account is banned without making up a reason, and offers an appeal', async () => {
    const wrapper = render(ban(), true)

    expect(wrapper.text()).toContain('你的账号已被封禁')
    expect(wrapper.text()).not.toContain('原因')
    expect(wrapper.text()).not.toContain('限制期间')
    const button = wrapper.findAll('button').find(node => node.text() === '申诉')!
    await button.trigger('click')
    expect(wrapper.emitted('appeal')).toHaveLength(1)
  })

  it('gives the reasons written for the account', () => {
    expect(render(ban({ reasons: ['多次发布广告'] }), true).text()).toContain('原因：多次发布广告')
  })

  it('tells a banned account where the answer to its appeal will be, since it cannot read messages', () => {
    const wrapper = render(
      ban({
        appealable: false,
        appeal: {
          status: 'PENDING',
          decision_note: null,
          created_at: '2026-12-02T00:00:00.000Z',
          decided_at: null,
        },
      }),
      true,
    )

    expect(wrapper.text()).toContain('申诉已提交，正在审核，结果会显示在此页面')
    expect(wrapper.text()).not.toContain('站内信')
    expect(wrapper.find('button').exists()).toBe(false)
  })

  it('shows how the appeal ended and what the moderator replied', () => {
    const wrapper = render(
      ban({
        appealable: false,
        appeal: {
          status: 'DENIED',
          decision_note: '证据充分',
          created_at: '2026-12-02T00:00:00.000Z',
          decided_at: '2026-12-03T00:00:00.000Z',
        },
      }),
      true,
    )

    expect(wrapper.text()).toContain('申诉未通过')
    expect(wrapper.text()).toContain('管理员回复：证据充分')
    expect(wrapper.find('button').exists()).toBe(false)
  })

  it('still says the account is banned when the ban has no record to appeal against', () => {
    const wrapper = render(null, true)

    expect(wrapper.text()).toContain('你的账号已被封禁')
    expect(wrapper.find('button').exists()).toBe(false)
  })

  it('offers an appeal against a restriction too, and answers by message as before', () => {
    const restricted = render(ban({ action: 'RESTRICT' }))
    expect(restricted.text()).toContain('你的账号已被限制')
    expect(restricted.text()).toContain('限制期间')
    expect(restricted.findAll('button').map(node => node.text())).toEqual(['申诉'])

    const appealed = render(
      ban({
        action: 'RESTRICT',
        appealable: false,
        appeal: {
          status: 'PENDING',
          decision_note: null,
          created_at: '2026-12-02T00:00:00.000Z',
          decided_at: null,
        },
      }),
    )
    expect(appealed.text()).toContain('结果会通过站内信通知你')
  })

  it('shows nothing for an account in good standing', () => {
    expect(render(null).text()).toBe('')
  })
})
