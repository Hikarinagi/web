import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { describe, expect, it } from 'vitest'
import PrizeCard from '../../app/components/me/prize/Card.vue'
import Message from '../../app/components/locale/Message.vue'
import type { PrizesPageData } from '~~/server/api/pages/me/prizes.get'
import { i18n } from '../stubs/i18n'

type Item = PrizesPageData['list']['items'][number]

const dialog = (name: string) =>
  defineComponent({
    name,
    props: { open: Boolean, initial: { type: String, default: null } },
    setup: () => () => null,
  })

const global = {
  plugins: [i18n],
  components: { LocaleMessage: Message },
  stubs: {
    NuxtLink: defineComponent({
      name: 'NuxtLink',
      props: { to: { type: String, required: true } },
      setup: props => () => h('a', { href: props.to }),
    }),
    Button: defineComponent({
      name: 'Button',
      setup:
        (_, { slots }) =>
        () =>
          h('button', slots.default?.()),
    }),
    LotteryPrizeImage: defineComponent({ name: 'LotteryPrizeImage', setup: () => () => null }),
    LotteryCodeDialog: dialog('LotteryCodeDialog'),
    LotteryAccountDialog: dialog('LotteryAccountDialog'),
  },
}

const base: Item = {
  id: 2,
  account: 'player@example.test',
  claim_by: '2099-01-01T00:00:00.000Z',
  claimed_at: null,
  created_at: '2026-12-01T17:10:00.000Z',
  delivered_at: null,
  lottery: { id: 3, title: '冬季特卖文章抽奖', post_id: null, article_id: 244 },
  prize: {
    id: 5,
    tier: '一等奖',
    name: 'DLsite 优惠券 500 元',
    kind: 'ACCOUNT',
    quantity: 1,
  } as Item['prize'],
  revoke_note: null,
  status: 'SUBMITTED',
}

describe('MePrizeCard', () => {
  it('names the lottery and tier in one sentence and opens the content the lottery lives on', () => {
    const wrapper = mount(PrizeCard, { props: { item: base }, global })
    expect(wrapper.text()).toContain('冬季特卖文章抽奖的一等奖')
    const link = wrapper.get('a')
    expect(link.attributes('href')).toBe('/articles/244')
    expect(link.attributes('aria-label')).toBe('查看冬季特卖文章抽奖所在的文章')
  })

  it('puts the pending delivery before the account it goes to', () => {
    const wrapper = mount(PrizeCard, { props: { item: base }, global })
    expect(wrapper.text()).toContain('等待发放到 player@example.test')
    expect(wrapper.get('button').text()).toBe('修改账号')
  })

  it('says the prize was revoked even when no note was left', () => {
    const wrapper = mount(PrizeCard, {
      props: { item: { ...base, status: 'REVOKED', account: null } },
      global,
    })
    expect(wrapper.text()).toContain('中奖资格已取消')
    expect(wrapper.text()).not.toContain('null')
    expect(wrapper.find('button').exists()).toBe(false)
  })
})
