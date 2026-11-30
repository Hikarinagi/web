import { describe, expect, it } from 'vitest'
import { dateText } from '../../../app/features/entry/date'
import { qualifierText, valueText } from '../../../app/features/wiki/value-text'

describe('dateText', () => {
  it('writes a month and day without a year the same way whichever form it comes in', () => {
    for (const date of ['0004-06-13', '06-13', '--06-13'])
      expect(dateText(date, 'MONTH_DAY')).toBe('6 月 13 日')
  })

  it('writes a date by its precision', () => {
    expect(dateText('2012-10-26', 'DAY')).toBe('2012 年 10 月 26 日')
    expect(dateText('2012-10-01', 'MONTH')).toBe('2012 年 10 月')
    expect(dateText('2012-01-01', 'YEAR')).toBe('2012 年')
  })

  it('is what the editor shows for a recorded month and day and for the dates of a period', () => {
    expect(
      valueText({ property: 'BIRTH_DATE', date: '0004-06-13', date_precision: 'MONTH_DAY' }),
    ).toBe('6 月 13 日')
    expect(
      qualifierText({
        period_from: '2012-10-01',
        period_from_precision: 'MONTH',
        period_to: '2015-03-31',
        period_to_precision: 'DAY',
        part: '第一部',
      }),
    ).toBe('适用于第一部，2012 年 10 月 至 2015 年 3 月 31 日')
  })
})
