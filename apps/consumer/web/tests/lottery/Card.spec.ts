import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Card from '../../app/components/lottery/Card.vue'
import Status from '../../app/components/lottery/card/Status.vue'
import Message from '../../app/components/locale/Message.vue'
import type { BackendLottery } from '~/features/lottery/lottery'
import { i18n } from '../stubs/i18n'

const dialog = (name: string) =>
  defineComponent({
    name,
    props: { open: Boolean, initial: { type: String, default: null } },
    emits: ['claimed', 'submitted', 'update:open'],
    setup: () => () => h('div'),
  })

const global = {
  plugins: [i18n],
  components: { LotteryCardStatus: Status, LocaleMessage: Message },
  stubs: {
    Button: defineComponent({
      name: 'Button',
      setup:
        (_, { slots }) =>
        () =>
          h('button', slots.default?.()),
    }),
    LotteryPrizeImage: defineComponent({ name: 'LotteryPrizeImage', setup: () => () => null }),
    LotteryDetails: defineComponent({
      name: 'LotteryDetails',
      props: { entry: { type: Object, required: true } },
      setup: () => () => null,
    }),
    LotteryCodeDialog: dialog('LotteryCodeDialog'),
    LotteryAccountDialog: dialog('LotteryAccountDialog'),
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
  draws_at: '2026-11-20T12:00:00.000Z',
  announce_by: '2026-11-21T12:00:00.000Z',
  announce_hours: 24,
  claim_days: 7,
  standby_count: 0,
  refill: false,
  min_account_days: 30,
  contact: 'host@example.com',
  participant_count: 10,
  beacon: null,
  prizes: [],
  conditions: [],
  preset_label: null,
  viewer: { joined: false, ineligible: null, result: null },
}

const won = (
  kind: 'CODE' | 'ACCOUNT',
  status: 'PENDING' | 'SUBMITTED' | 'DONE',
  account: string | null = null,
): BackendLottery => ({
  ...base,
  phase: 'ANNOUNCED',
  prizes: [
    {
      id: 5,
      tier: '一等奖',
      name: 'DLsite 点数',
      kind,
      quantity: 1,
    } as BackendLottery['prizes'][number],
  ],
  viewer: {
    joined: true,
    ineligible: null,
    result: {
      kind: 'WON',
      winner_id: 7,
      prize_id: 5,
      status,
      claim_by: '2099-01-01T00:00:00.000Z',
      standby_rank: null,
      exclusion: null,
      revoke_note: null,
      account,
    },
  },
})

const request = vi.fn()

beforeEach(() => {
  request.mockReset()
  vi.stubGlobal('hikariRequest', request)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('LotteryCard', () => {
  it('shows staff the lottery as everyone sees it, without a join button or a reason', () => {
    const wrapper = mount(Card, {
      props: { initial: { ...base, viewer: { ...base.viewer, ineligible: 'STAFF' } } },
      global,
    })
    expect(wrapper.text()).not.toContain('不能参与')
    expect(wrapper.text()).toContain('10 人参与')
    expect(wrapper.findComponent({ name: 'Button' }).exists()).toBe(false)
  })

  it('marks a lottery the viewer has joined until its result is out', () => {
    for (const phase of ['OPEN', 'DRAWING'] as const) {
      const wrapper = mount(Card, {
        props: { initial: { ...base, phase, viewer: { ...base.viewer, joined: true } } },
        global,
      })
      expect(wrapper.text()).toContain('已参与')
      expect(wrapper.findComponent({ name: 'Button' }).exists()).toBe(false)
    }
  })

  it('tells a new account why it cannot take part, instead of hiding the button silently', () => {
    const wrapper = mount(Card, {
      props: {
        initial: {
          ...base,
          min_account_days: 7,
          viewer: { ...base.viewer, ineligible: 'NEW_ACCOUNT' },
        },
      },
      global,
    })
    expect(wrapper.text()).toContain('不能参与：截至开奖时注册不满 7 天')
    expect(wrapper.findComponent({ name: 'Button' }).exists()).toBe(false)
  })

  it('shows why a cancelled lottery was stopped and offers no way to join', () => {
    const wrapper = mount(Card, {
      props: {
        initial: {
          ...base,
          phase: 'CANCELLED',
          cancelled_at: '2026-11-10T04:00:00.000Z',
          cancel_reason: '奖品供应方取消合作',
        },
      },
      global,
    })
    expect(wrapper.text()).toContain('已中止：奖品供应方取消合作')
    expect(wrapper.findComponent({ name: 'Button' }).exists()).toBe(false)
  })

  it('shows how long until the draw instead of the full date', () => {
    const wrapper = mount(Card, { props: { initial: base }, global })
    const time = wrapper.findComponent({ name: 'HnTime' })
    expect(time.props('format')).toBe('relative')
    expect(time.props('value')).toBe(base.draws_at)
    expect(wrapper.text()).toContain('10 人参与')
  })

  it('opens the details from anywhere on the card', async () => {
    const wrapper = mount(Card, { props: { initial: base }, global })
    const details = wrapper.findComponent({ name: 'LotteryDetails' })
    expect(details.props('entry').open.value).toBe(false)

    await wrapper.get('button[aria-label="查看抽奖详情：新年抽奖"]').trigger('click')

    expect(details.props('entry').open.value).toBe(true)
    expect(request).not.toHaveBeenCalled()
  })

  it('waits for the winners of an announced lottery before opening its details', async () => {
    let resolve!: (value: unknown) => void
    request.mockReturnValue(new Promise(done => (resolve = done)))
    const wrapper = mount(Card, { props: { initial: { ...base, phase: 'ANNOUNCED' } }, global })
    const cover = wrapper.get('button[aria-label="查看抽奖详情：新年抽奖"]')

    await cover.trigger('click')
    const entry = wrapper.findComponent({ name: 'LotteryDetails' }).props('entry')
    expect(entry.open.value).toBe(false)
    expect(cover.attributes('disabled')).toBeDefined()
    expect(cover.attributes('aria-busy')).toBe('true')

    resolve([])
    await flushPromises()

    expect(entry.open.value).toBe(true)
    expect(cover.attributes('disabled')).toBeUndefined()
  })

  it('keeps the code dialog open after the code is claimed and the card refreshes', async () => {
    request.mockResolvedValue(won('CODE', 'DONE'))
    const wrapper = mount(Card, { props: { initial: won('CODE', 'PENDING') }, global })

    await wrapper.findComponent({ name: 'Button' }).trigger('click')
    const before = wrapper.findComponent({ name: 'LotteryCodeDialog' })
    expect(before.props('open')).toBe(true)

    before.vm.$emit('claimed')
    await flushPromises()

    const after = wrapper.findComponent({ name: 'LotteryCodeDialog' })
    expect(after.exists()).toBe(true)
    expect(after.props('open')).toBe(true)
  })

  it('lets a submitted account be changed starting from the account on file', () => {
    const wrapper = mount(Card, {
      props: { initial: won('ACCOUNT', 'SUBMITTED', 'dlsite-user') },
      global,
    })
    expect(wrapper.findComponent({ name: 'Button' }).text()).toBe('修改账号')
    expect(wrapper.findComponent({ name: 'LotteryAccountDialog' }).props('initial')).toBe(
      'dlsite-user',
    )
  })
})
