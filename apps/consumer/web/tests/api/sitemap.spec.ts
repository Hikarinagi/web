import { describe, expect, it } from 'vitest'
import { TEMPLATE_DATES, lastmodOf } from '../../server/utils/sitemap'

describe('lastmodOf', () => {
  const template = TEMPLATE_DATES.galgames

  it('lifts an entry revised before the template date to the template date', () => {
    expect(lastmodOf('galgames', '2026-12-08T10:39:08.000Z')).toBe(template)
    expect(lastmodOf('light-novel-volumes', '2025-01-01T00:00:00.000Z')).toBe(
      TEMPLATE_DATES['light-novel-volumes'],
    )
  })

  it('keeps an entry revised after the template date', () => {
    expect(lastmodOf('galgames', '2026-12-22T08:00:00.000Z')).toBe('2026-12-22T08:00:00.000Z')
    expect(lastmodOf('galgame-downloads', '2027-01-03T00:00:00.000Z')).toBe(
      '2027-01-03T00:00:00.000Z',
    )
  })

  it('returns the entry time unchanged for a type without a template date', () => {
    expect(lastmodOf('characters', '2026-12-08T10:39:08.000Z')).toBe('2026-12-08T10:39:08.000Z')
    expect(lastmodOf('characters', null)).toBeUndefined()
    expect(lastmodOf('characters', undefined)).toBeUndefined()
  })

  it('falls back to the template date when the entry time is empty or invalid', () => {
    expect(lastmodOf('light-novels', null)).toBe(TEMPLATE_DATES['light-novels'])
    expect(lastmodOf('light-novels', undefined)).toBe(TEMPLATE_DATES['light-novels'])
    expect(lastmodOf('light-novels', '')).toBe(TEMPLATE_DATES['light-novels'])
    expect(lastmodOf('light-novels', 'not a date')).toBe(TEMPLATE_DATES['light-novels'])
  })

  it('compares by time rather than by string', () => {
    expect(lastmodOf('galgames', '2026-12-08T10:39:08Z')).toBe(template)
    expect(lastmodOf('galgames', '2026-12-21T07:00:00+08:00')).toBe(template)
    expect(lastmodOf('galgames', '2026-12-21T09:00:00+08:00')).toBe('2026-12-21T09:00:00+08:00')
    expect(lastmodOf('galgames', '2026-12-21T00:00:01Z')).toBe('2026-12-21T00:00:01Z')
  })
})
