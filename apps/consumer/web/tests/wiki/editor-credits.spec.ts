import { describe, expect, it } from 'vitest'
import { creditSections, repeatedCredits, splitColumns } from '~/features/wiki/editor/credits'
import { emptyValue } from '~/features/wiki/editor/draft'
import type { WorkingValue } from '~/features/wiki/editor/working'

const credit = (
  id: number,
  code: string | null,
  text: string,
  state: WorkingValue['state'] = 'same',
): WorkingValue => ({
  id,
  property: 'CREDIT',
  value: { ...emptyValue(), code, text },
  before: null,
  state,
  reason: null,
  moved: null,
})

describe('credit sections', () => {
  it('groups credits by role in the order of the roles, then unknown roles, then credits without one', () => {
    const items = [
      credit(1, 'MUSIC', '甲'),
      credit(2, 'SCENARIO', '乙'),
      credit(3, null, '丙'),
      credit(4, 'MUSIC', '丁'),
      credit(5, 'RETIRED', '戊'),
    ]
    expect(
      creditSections(items, ['SCENARIO', 'MUSIC']).map(section => [
        section.code,
        section.items.map(item => item.id),
      ]),
    ).toEqual([
      ['SCENARIO', [2]],
      ['MUSIC', [1, 4]],
      ['RETIRED', [5]],
      ['', [3]],
    ])
  })

  it('splits the sections into two columns of about the same height without reordering them', () => {
    const section = (rows: number) => ({ items: Array.from({ length: rows }) })
    const sections = [section(1), section(7), section(1), section(2), section(3)]
    expect(splitColumns(sections).map(column => column.length)).toEqual([2, 3])
    expect(splitColumns(sections).flat()).toEqual(sections)
    const one = section(4)
    expect(splitColumns([one])).toEqual([[one]])
    expect(splitColumns([])).toEqual([])
  })

  it('marks credits that repeat another live one and ignores removed ones', () => {
    const items = [
      credit(1, 'MUSIC', '甲'),
      credit(2, 'MUSIC', '甲 '),
      credit(3, 'MUSIC', '甲', 'removed'),
      credit(4, 'SCENARIO', '甲'),
    ]
    expect([...repeatedCredits(items)]).toEqual([1, 2])
  })
})
