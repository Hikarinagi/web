import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { MascotFortuneWork } from '~~/server/api/mascot/fortune.get'
import {
  celebratedYear,
  isFortuneDay,
  isLastFortuneDay,
  isWish,
  msToNewYear,
} from '~/features/new-year/calendar'
import { useCountdown } from '~/features/new-year/composables/useCountdown'
import { drawFortune, readFortune, saveFortune } from '~/features/new-year/fortune'
import newYearLocale from '~~/i18n/locales/zh-CN/new-year'

vi.mock('~/features/new-year/confetti', () => ({
  popConfetti: vi.fn(),
  setOffFireworks: vi.fn(),
}))

const WORK: MascotFortuneWork = {
  kind: 'galgame',
  title: 'title',
  path: '/galgames/1',
  cover: {
    id: 1,
    src: 'images/1.webp',
    width: 100,
    height: 150,
    thumb_hash: null,
    nsfw: false,
    sexual: 0,
    violence: 0,
  },
}

describe('new year calendar', () => {
  it('opens the fortune from New Year’s Day through the third', () => {
    expect(isFortuneDay(new Date(2026, 11, 31, 23, 59))).toBe(false)
    expect(isFortuneDay(new Date(2027, 0, 1))).toBe(true)
    expect(isFortuneDay(new Date(2027, 0, 3, 23, 59))).toBe(true)
    expect(isFortuneDay(new Date(2027, 0, 4))).toBe(false)
    expect(isLastFortuneDay(new Date(2027, 0, 2))).toBe(false)
    expect(isLastFortuneDay(new Date(2027, 0, 3))).toBe(true)
  })

  it('names the year being celebrated and counts down to it', () => {
    expect(celebratedYear(new Date(2026, 11, 31))).toBe(2027)
    expect(celebratedYear(new Date(2027, 0, 2))).toBe(2027)
    expect(celebratedYear(new Date(2027, 5, 1))).toBeNull()
    expect(msToNewYear(new Date(2026, 11, 31, 23, 59, 50))).toBe(10_000)
  })

  it('answers a wish only as the whole query and only around the new year', () => {
    const eve = new Date(2026, 11, 31, 20)
    const phrases = [...Object.values(newYearLocale.wish), 'happynewyear']
    for (const query of [
      '新年快乐',
      '2027 新年快乐！',
      '元旦快乐～',
      'Happy New Year 2027',
      '2027',
    ]) {
      expect(isWish(query, eve, phrases), query).toBe(true)
    }
    for (const query of ['', '新年', '2026', '新年快乐的她']) {
      expect(isWish(query, eve, phrases), query).toBe(false)
    }
    expect(isWish('2027', new Date(2027, 2, 1), phrases)).toBe(false)
  })
})

describe('new year fortune', () => {
  beforeEach(() => localStorage.clear())

  it('keeps one slip per day', () => {
    const day = new Date(2027, 0, 1, 9)
    const fortune = drawFortune(WORK, day)
    saveFortune(fortune)
    expect(readFortune(new Date(2027, 0, 1, 23))).toEqual(fortune)
    expect(readFortune(new Date(2027, 0, 2))).toBeNull()
  })

  it('has a verse and a level in the language pack for every draw', () => {
    for (let step = 0; step < 100; step += 1) {
      const { level, verse } = drawFortune(WORK, new Date(2027, 0, 1), () => step / 100)
      expect(newYearLocale.fortune.level[level]).toBeTruthy()
      expect(newYearLocale.fortune.verse[verse]).toBeTruthy()
    }
  })
})

describe('new year countdown', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  function run(visible: () => boolean) {
    const onNotice = vi.fn()
    const onNewYear = vi.fn()
    let countdown!: ReturnType<typeof useCountdown>
    const wrapper = mount({
      setup() {
        countdown = useCountdown({ visible, onNotice, onNewYear })
        return () => null
      },
    })
    return { wrapper, countdown, onNotice, onNewYear }
  }

  it('gives notice, counts ten to one, then turns the year once', () => {
    vi.setSystemTime(new Date(2026, 11, 31, 20))
    const { wrapper, countdown, onNotice, onNewYear } = run(() => true)
    vi.advanceTimersByTime(4 * 60 * 60_000 - 16_000)
    expect(onNotice).toHaveBeenCalledOnce()
    expect(countdown.seconds.value).toBeNull()

    const seen: (number | null)[] = []
    vi.advanceTimersByTime(6_000)
    for (let step = 0; step < 10; step += 1) {
      seen.push(countdown.seconds.value)
      vi.advanceTimersByTime(1_000)
    }
    expect(seen).toEqual([10, 9, 8, 7, 6, 5, 4, 3, 2, 1])
    expect(countdown.seconds.value).toBeNull()
    expect(onNewYear).toHaveBeenCalledOnce()
    expect(onNewYear).toHaveBeenCalledWith(2027)
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('stays silent while she is not on stage', () => {
    vi.setSystemTime(new Date(2026, 11, 31, 23, 59, 30))
    const { wrapper, countdown, onNotice, onNewYear } = run(() => false)
    vi.advanceTimersByTime(25_000)
    expect(countdown.seconds.value).toBeNull()
    vi.advanceTimersByTime(10_000)
    expect(onNotice).not.toHaveBeenCalled()
    expect(onNewYear).not.toHaveBeenCalled()
    wrapper.unmount()
  })
})
