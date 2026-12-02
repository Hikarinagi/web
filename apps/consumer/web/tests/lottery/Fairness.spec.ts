import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Fairness from '../../app/components/lottery/detail/Fairness.vue'
import Message from '../../app/components/locale/Message.vue'
import type { BackendLottery } from '~/features/lottery/lottery'
import { i18n } from '../stubs/i18n'

const lottery = (at: string, randomness: string | null) =>
  ({
    id: 1,
    beacon: {
      chain_hash: '52db9ba7',
      round: 1000000,
      at,
      url: 'https://api.drand.sh/52db9ba7/public/1000000',
      randomness,
    },
  }) as BackendLottery

const render = (value: BackendLottery) =>
  mount(Fairness, {
    props: { lottery: value },
    global: { plugins: [i18n], components: { LocaleMessage: Message } },
  })

describe('LotteryDetailFairness', () => {
  it('holds back the drand link until the round has been produced', () => {
    const wrapper = render(lottery('2099-01-01T00:00:00.000Z', null))
    expect(wrapper.text()).toContain('该轮随机数将于')
    expect(wrapper.text()).not.toContain('在 drand 查看该轮随机数')
    expect(wrapper.find('a[href^="https://api.drand.sh"]').exists()).toBe(false)
  })

  it('links to the round once it has been produced', () => {
    const wrapper = render(lottery('2026-11-01T00:00:00.000Z', 'ab'.repeat(32)))
    expect(wrapper.text()).toContain('该轮随机数已于')
    expect(wrapper.get('a[href^="https://api.drand.sh"]').text()).toBe('在 drand 查看该轮随机数')
  })
})
