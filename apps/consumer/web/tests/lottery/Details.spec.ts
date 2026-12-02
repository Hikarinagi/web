import { mount } from '@vue/test-utils'
import { defineComponent, effectScope, h, type EffectScope } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Details from '../../app/components/lottery/Details.vue'
import type { BackendLottery } from '~/features/lottery/lottery'
import { useLotteryEntry } from '~/features/lottery/useLotteryEntry'
import { i18n } from '../stubs/i18n'

const empty = (name: string) =>
  defineComponent({ name, inheritAttrs: false, setup: () => () => null })

const global = {
  plugins: [i18n],
  stubs: {
    HnDialog: defineComponent({
      name: 'HnDialog',
      props: {
        open: Boolean,
        title: { type: String, required: true },
        description: { type: String, default: undefined },
      },
      setup:
        (_, { slots }) =>
        () =>
          h('div', [slots.content?.({}), slots.footer?.({})]),
    }),
    Button: defineComponent({
      name: 'Button',
      setup:
        (_, { slots }) =>
        () =>
          h('button', slots.default?.()),
    }),
    LotteryDetailSteps: defineComponent({
      name: 'LotteryDetailSteps',
      emits: ['comment'],
      setup: () => () => null,
    }),
    LotteryDetailViewer: empty('LotteryDetailViewer'),
    LotteryCardStatus: empty('LotteryCardStatus'),
    LotteryPrizeImage: empty('LotteryPrizeImage'),
    LotteryDetailPrizes: empty('LotteryDetailPrizes'),
    LotteryDetailWinners: empty('LotteryDetailWinners'),
    LotteryDetailRules: empty('LotteryDetailRules'),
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

const navigate = vi.fn()
let scope: EffectScope

function render(lottery: BackendLottery, path: string) {
  vi.stubGlobal('useRoute', () => ({ path }))
  scope = effectScope()
  const entry = scope.run(() => useLotteryEntry(() => lottery))!
  entry.open.value = true
  return { entry, wrapper: mount(Details, { props: { entry }, global }) }
}

beforeEach(() => {
  navigate.mockReset()
  vi.stubGlobal('navigateTo', navigate)
  vi.stubGlobal('hikariRequest', vi.fn())
})

afterEach(() => {
  scope.stop()
  vi.unstubAllGlobals()
})

describe('LotteryDetails', () => {
  it('closes itself to reach the comments when it is open on the lottery’s own post', async () => {
    const { entry, wrapper } = render(base, '/posts/3')

    wrapper.findComponent({ name: 'LotteryDetailSteps' }).vm.$emit('comment')
    await flushMicrotasks()

    expect(entry.open.value).toBe(false)
    expect(navigate).not.toHaveBeenCalled()
  })

  it('goes to the comments of the lottery’s home when it is open anywhere else', async () => {
    const { entry, wrapper } = render({ ...base, post_id: null, article_id: 4 }, '/')

    wrapper.findComponent({ name: 'LotteryDetailSteps' }).vm.$emit('comment')
    await flushMicrotasks()

    expect(entry.open.value).toBe(false)
    expect(navigate).toHaveBeenCalledWith({ path: '/articles/4', hash: '#comments' })
  })

  it('offers joining in the footer while the lottery is open to the viewer', () => {
    const { wrapper } = render(base, '/')
    expect(wrapper.findComponent({ name: 'Button' }).text()).toBe('参与抽奖')
  })

  it('puts the draw time and the number of entrants under the title', () => {
    const { wrapper } = render(base, '/')
    const description = wrapper.findComponent({ name: 'HnDialog' }).props('description')
    expect(description).toMatch(/^12 月 \d+ 日 \d{2}:\d{2} 开奖，共 10 人参与$/)
  })

  it('lists the conditions only to viewers who can still take part', () => {
    expect(render(base, '/').wrapper.findComponent({ name: 'LotteryDetailSteps' }).exists()).toBe(
      true,
    )
    scope.stop()
    const staff = render({ ...base, viewer: { ...base.viewer, ineligible: 'STAFF' } }, '/')
    expect(staff.wrapper.findComponent({ name: 'LotteryDetailSteps' }).exists()).toBe(false)
  })

  it('still shows the prizes of a cancelled lottery but no footer, conditions or winners', () => {
    const { wrapper } = render(
      { ...base, phase: 'CANCELLED', cancelled_at: '2026-11-28T02:00:00.000Z' },
      '/',
    )
    expect(wrapper.findComponent({ name: 'LotteryDetailPrizes' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'Button' }).exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'HnDialog' }).props('description')).toBeUndefined()
    expect(wrapper.findComponent({ name: 'LotteryDetailSteps' }).exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'LotteryDetailWinners' }).exists()).toBe(false)
  })
})

function flushMicrotasks() {
  return new Promise(resolve => setTimeout(resolve))
}
