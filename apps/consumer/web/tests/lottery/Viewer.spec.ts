import { mount } from '@vue/test-utils'
import { defineComponent, effectScope, h, type EffectScope } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Viewer from '../../app/components/lottery/detail/Viewer.vue'
import type { BackendLottery } from '~/features/lottery/lottery'
import { useLotteryEntry } from '~/features/lottery/useLotteryEntry'
import { i18n } from '../stubs/i18n'

const global = {
  plugins: [i18n],
  stubs: {
    LotteryConditions: defineComponent({ name: 'LotteryConditions', setup: () => () => h('ul') }),
    LotteryDetailResult: defineComponent({ name: 'LotteryDetailResult', setup: () => () => null }),
  },
}

const base: BackendLottery = {
  id: 1,
  title: '新年抽奖',
  phase: 'OPEN',
  organizer: {
    id: 2,
    name: 'host',
    nickname: null,
    avatar: null,
    equipped_badges: [],
    equipped_frame: null,
    role: 'USER',
  },
  post_id: 3,
  article_id: null,
  cancelled_at: null,
  cancel_reason: null,
  published_at: '2026-11-01T00:00:00.000Z',
  starts_at: '2026-11-01T00:00:00.000Z',
  draws_at: '2026-12-02T17:07:00.000Z',
  announce_by: '2026-12-03T17:07:00.000Z',
  announce_hours: 24,
  claim_days: 7,
  standby_count: 0,
  refill: false,
  min_account_days: 30,
  contact: 'host@example.com',
  participant_count: 10,
  beacon: null,
  prizes: [],
  conditions: [{ kind: 'COMMENT', met: false }],
  preset_label: null,
  viewer: { joined: false, ineligible: null, result: null },
}

let scope: EffectScope

function render(lottery: BackendLottery) {
  scope = effectScope()
  const entry = scope.run(() => useLotteryEntry(() => lottery))!
  return mount(Viewer, { props: { entry }, global })
}

beforeEach(() => {
  vi.stubGlobal('hikariRequest', vi.fn())
})

afterEach(() => {
  scope.stop()
  vi.unstubAllGlobals()
})

describe('LotteryDetailViewer', () => {
  it('says nothing to staff about their own eligibility', () => {
    const wrapper = render({ ...base, viewer: { ...base.viewer, ineligible: 'STAFF' } })
    expect(wrapper.text()).toBe('')
  })

  it('tells a new account why it cannot take part', () => {
    const wrapper = render({ ...base, viewer: { ...base.viewer, ineligible: 'NEW_ACCOUNT' } })
    expect(wrapper.text()).toContain('不能参与')
    expect(wrapper.text()).toContain('截至开奖时注册不满 30 天')
  })

  it('tells a participant what comes next without repeating the draw time', () => {
    const wrapper = render({ ...base, viewer: { ...base.viewer, joined: true } })
    expect(wrapper.text()).toContain('你已参与')
    expect(wrapper.text()).toContain('中奖后会通过系统消息通知你。')
    expect(wrapper.text()).not.toContain('2026')
  })
})
