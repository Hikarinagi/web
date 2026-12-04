import { Select } from '@hina-ui/vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import WikiFieldCredit from '~/components/wiki/field/Credit.vue'
import WikiWorkCredits from '~/components/wiki/work/Credits.vue'
import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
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

describe('credit roles in the editor', () => {
  const definition = { property: 'CREDIT', codes: ['AUTHOR', 'PUBLISHER'], clauses: [] } as never
  const options = (wrapper: ReturnType<typeof mount>) =>
    (wrapper.findComponent(Select).props('options') as { label: string }[]).map(
      option => option.label,
    )

  function section(type: string) {
    const editor = {
      property: () => ({ values: [credit(1, 'PUBLISHER', '集英社')], deprecated: [] }),
      typeOf: () => type,
    }
    const wrapper = mount(WikiWorkCredits, {
      props: { entry: 7, definition, title: '制作信息' },
      global: {
        provide: { [ENTRY_EDITOR as symbol]: editor },
        stubs: {
          WikiWorkCreditSection: true,
          WikiFieldRule: true,
          WikiFieldIssues: true,
          WikiFieldDeleted: true,
        },
      },
    })
    const shown = {
      section: wrapper.get('wiki-work-credit-section-stub').attributes('label'),
      options: options(wrapper),
    }
    wrapper.unmount()
    return shown
  }

  function row(type: 'BOOK' | 'VOLUME_SET' | 'PRODUCT') {
    const wrapper = mount(WikiFieldCredit, {
      props: {
        definition,
        type,
        label: '制作信息',
        value: 1,
        modelValue: { ...emptyValue(), code: 'PUBLISHER', text: '集英社' },
      },
      global: { stubs: { WikiFieldName: true } },
    })
    const shown = options(wrapper)
    wrapper.unmount()
    return shown
  }

  it('names the publisher by the entry in the sections of a series and the roles to add', () => {
    expect(section('SERIES')).toEqual({ section: '出版社', options: ['作者', '出版社'] })
    expect(section('GAME')).toEqual({ section: '发行', options: ['作者', '发行'] })
  })

  it('names the publisher by the entry in the role of a value row', () => {
    expect(row('BOOK')).toEqual(['作者', '出版社'])
    expect(row('VOLUME_SET')).toEqual(['作者', '出版社'])
    expect(row('PRODUCT')).toEqual(['作者', '发行'])
  })
})
