import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import Card from '../../app/components/checkin/Card.vue'
import Week from '../../app/components/checkin/Week.vue'
import type { CheckInStatus } from '../../app/features/checkin/checkin'
import { signedRuns, weekDays } from '../../app/features/checkin/week'
import { cn } from '../../app/utils/cn'
import { i18n } from '../stubs/i18n'

const live = ref<CheckInStatus | null>(null)
const checkIn = vi.fn()
const open = vi.fn()

const week = (signed: number[], today = 3) =>
  Array.from({ length: 7 }, (_, index) => ({
    date: `2026-12-${21 + index}`,
    checked_in: signed.includes(index),
    is_today: index === today,
  }))

function status(fields: Partial<CheckInStatus> = {}) {
  return {
    checked_in_today: false,
    week: week([0, 1, 2]),
    streak: 5,
    longest_streak: 9,
    points: 100,
    earning: 'OPEN',
    earning_after_days: null,
    config: {
      daily_point_min: 1,
      daily_point_max: 10,
      milestones: [
        { days: 15, bonus: 100 },
        { days: 7, bonus: 50 },
      ],
    },
    ...fields,
  } as CheckInStatus
}

const render = (fields?: Partial<CheckInStatus>) =>
  mount(Card, {
    props: { initial: status(fields) },
    global: {
      plugins: [i18n],
      components: { CheckinWeek: Week },
      directives: { tooltip: () => {} },
      mocks: { cn },
      stubs: { HikariPoint: { props: ['alt'], template: '<img :alt="alt" />' } },
    },
  })

const button = (wrapper: ReturnType<typeof render>, text: string) =>
  wrapper.findAll('button').find(node => node.text() === text)

beforeEach(() => {
  live.value = null
  checkIn.mockReset()
  open.mockReset()
  Object.assign(globalThis, {
    useCheckin: () => ({ status: live, checking: ref(false), checkIn, open }),
  })
})

describe('CheckinCard', () => {
  it('shows the streak, the nearest reward and checks in with one click', async () => {
    const wrapper = render()
    expect(wrapper.text()).toContain('已连续签到 5 天')
    expect(wrapper.text()).toContain('再连续签到 2 天，额外获得 50 光点')
    await button(wrapper, '签到')!.trigger('click')
    expect(checkIn).toHaveBeenCalledOnce()
  })

  it('follows the live status once there is one', async () => {
    const wrapper = render()
    live.value = status({ checked_in_today: true, streak: 6, week: week([0, 1, 2, 3]) })
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('已连续签到 6 天')
    expect(wrapper.text()).toContain('今日已签到')
    expect(button(wrapper, '签到')).toBeUndefined()
    expect(wrapper.findAll('[aria-label="已签到"]')).toHaveLength(4)
  })

  it('marks the day the reward falls on', () => {
    const wrapper = render()
    expect(wrapper.find('img').attributes('alt')).toBe('连续签到满 7 天，额外获得 50 光点')
  })

  it('says it plainly when today is the day of the reward', () => {
    expect(render({ streak: 6 }).text()).toContain('今天签到，额外获得 50 光点')
  })

  it('does not count on a streak that is not there', () => {
    const wrapper = render({ streak: 0, week: week([]) })
    expect(wrapper.text()).toContain('每日签到')
    expect(wrapper.text()).toContain('连续签到满 7 天，额外获得 50 光点')
  })

  it('names the daily points once every reward is taken', () => {
    const wrapper = render({ streak: 20 })
    expect(wrapper.text()).toContain('每日签到可获得 1 至 10 光点')
    expect(wrapper.find('img').exists()).toBe(false)
  })

  it('tells a new account when points start, without promising a reward', () => {
    const wrapper = render({ earning: 'NEW_ACCOUNT', earning_after_days: 3 })
    expect(wrapper.text()).toContain('注册满 3 天后开始发放光点')
    expect(wrapper.text()).not.toContain('额外获得')
    expect(button(wrapper, '签到')).toBeDefined()
  })

  it('offers a restricted account the reason in place of the button', () => {
    const wrapper = render({ earning: 'RESTRICTED' })
    expect(button(wrapper, '签到')).toBeUndefined()
    expect(wrapper.find('a[href="/setting/enforcement"]').text()).toBe('查看原因')
  })
})

describe('week', () => {
  it('joins neighbouring signed days and leaves the others apart', () => {
    expect(signedRuns(week([0, 1, 4, 5, 6]))).toEqual([
      { start: 0, length: 2 },
      { start: 4, length: 3 },
    ])
    expect(signedRuns(week([]))).toEqual([])
  })

  it('counts the reward day from today, or from tomorrow once today is signed', () => {
    const rewarded = (fields: Partial<CheckInStatus>) =>
      weekDays(status(fields)).findIndex(day => day.reward)
    expect(rewarded({ streak: 6 })).toBe(3)
    expect(rewarded({ streak: 5 })).toBe(4)
    expect(rewarded({ streak: 6, checked_in_today: true })).toBe(4)
    expect(rewarded({ streak: 1 })).toBe(-1)
    expect(rewarded({ streak: 5, earning: 'PAUSED' })).toBe(-1)
  })
})
