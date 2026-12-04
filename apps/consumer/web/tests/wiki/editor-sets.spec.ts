import { describe, expect, it } from 'vitest'
import { emptyValue, type EditableEntry, type ValueDraft } from '~/features/wiki/editor/draft'
import { originalSet } from '~/features/wiki/editor/sets'

type Fields = Partial<Record<string, Partial<ValueDraft>>>

function parts(entries: [number, EditableEntry['type'], Fields][]) {
  return {
    entriesOf: (type: EditableEntry['type']) =>
      entries.filter(item => item[1] === type).map(([id]) => ({ id, type })),
    first: (id: number, property: string) => {
      const value = entries.find(item => item[0] === id)?.[2][property]
      return value ? { ...emptyValue(), ...value } : null
    },
  } as unknown as Parameters<typeof originalSet>[0]
}

const to = (id: number) => ({ target: { id, type: 'SERIES' as const, label: '' } })
const day = (date: string) => ({ date, date_precision: 'DAY' as const })

describe('originalSet', () => {
  const shelf = (extra: [number, EditableEntry['type'], Fields][] = []) =>
    parts([
      [70, 'VOLUME_SET', { SERIES: to(1) }],
      [80, 'VOLUME_SET', { SERIES: to(1) }],
      [2, 'VOLUME', { VOLUME_SET: to(80) }],
      [3, 'VOLUME', { VOLUME_SET: to(70) }],
      [20, 'BOOK', { INCLUDED_VOLUME: to(2), RELEASE_DATE: day('2002-03-18') }],
      [30, 'BOOK', { INCLUDED_VOLUME: to(3), RELEASE_DATE: day('1988-07-15') }],
      ...extra,
    ])

  it('takes the set whose earliest volume came out first', () => {
    expect(originalSet(shelf(), 1)).toBe(70)
    expect(originalSet(shelf(), 9)).toBeNull()
  })

  it('dates a volume by its original book, never by a translation, an omnibus or a digital edition when a print one exists', () => {
    const earlier = shelf([
      [
        21,
        'BOOK',
        {
          INCLUDED_VOLUME: to(2),
          RELEASE_DATE: day('1980-01-01'),
          BOOK_FORMAT: { code: 'TRANSLATION' },
        },
      ],
      [
        22,
        'BOOK',
        {
          INCLUDED_VOLUME: to(2),
          RELEASE_DATE: day('1981-01-01'),
          BOOK_FORMAT: { code: 'OMNIBUS' },
        },
      ],
      [
        23,
        'BOOK',
        {
          INCLUDED_VOLUME: to(2),
          RELEASE_DATE: day('1982-01-01'),
          BOOK_FORMAT: { code: 'DIGITAL' },
        },
      ],
    ])
    expect(originalSet(earlier, 1)).toBe(70)
    const digital = shelf([
      [4, 'VOLUME', { VOLUME_SET: to(80) }],
      [
        40,
        'BOOK',
        {
          INCLUDED_VOLUME: to(4),
          RELEASE_DATE: day('1982-01-01'),
          BOOK_FORMAT: { code: 'DIGITAL' },
        },
      ],
    ])
    expect(originalSet(digital, 1)).toBe(80)
  })

  it('compares dates at the lower precision, takes the lower id on a tie and puts undated sets last', () => {
    const tied = parts([
      [80, 'VOLUME_SET', { SERIES: to(1) }],
      [70, 'VOLUME_SET', { SERIES: to(1) }],
      [60, 'VOLUME_SET', { SERIES: to(1) }],
      [2, 'VOLUME', { VOLUME_SET: to(80) }],
      [3, 'VOLUME', { VOLUME_SET: to(70) }],
      [
        20,
        'BOOK',
        { INCLUDED_VOLUME: to(2), RELEASE_DATE: { date: '1988-01-01', date_precision: 'YEAR' } },
      ],
      [30, 'BOOK', { INCLUDED_VOLUME: to(3), RELEASE_DATE: day('1988-07-15') }],
    ])
    expect(originalSet(tied, 1)).toBe(70)
    const undated = parts([
      [80, 'VOLUME_SET', { SERIES: to(1) }],
      [70, 'VOLUME_SET', { SERIES: to(1) }],
    ])
    expect(originalSet(undated, 1)).toBe(70)
  })
})
