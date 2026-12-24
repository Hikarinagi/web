import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import WikiMergeConflicts from '~/components/wiki/merge/Conflicts.vue'
import WikiSaveEffects from '~/components/wiki/save/Effects.vue'
import { conflictKey } from '~/features/wiki/composables/useMergeFlow'
import type { EditPreview } from '~/features/wiki/editor/draft'
import { effectsOf } from '~/features/wiki/editor/effects'

const state = (id: number, entry: number, property: string, text: string | null, media?: number) =>
  ({
    id,
    entry_id: entry,
    property,
    status: 'ACTIVE',
    text,
    reading: null,
    original: null,
    code: null,
    target_id: null,
    date: null,
    date_precision: null,
    amount: null,
    currency: null,
    tax_included: null,
    number: null,
    media_id: media ?? null,
    part: null,
    language: null,
    versions: [],
    spoiler: 'NONE',
    period_from: null,
    period_from_precision: null,
    period_to: null,
    period_to_precision: null,
    citations: [],
  }) as unknown as EditPreview['merge_conflicts'][number]['values'][number]

const preview = (patch: Partial<EditPreview> = {}) =>
  ({
    summary: '',
    entries: [
      {
        entry_id: 1,
        type: 'CHARACTER',
        label_before: '佐藤梢',
        label_after: '佐藤梢',
        statements: [],
      },
      {
        entry_id: 2,
        type: 'CHARACTER',
        label_before: '犬飼武彦',
        label_after: '犬飼武彦',
        statements: [],
      },
    ],
    refs: [],
    violations: [],
    conflicts: [],
    withdrawn: [],
    merged: [],
    merge_conflicts: [],
    locked: [],
    verified: [],
    ...patch,
  }) as unknown as EditPreview

afterEach(() => vi.unstubAllGlobals())

describe('values a merge has to choose between', () => {
  const conflict = {
    from: 2,
    into: 1,
    property: 'GENDER',
    statements: [10, 20],
    values: [state(10, 1, 'GENDER', '女'), state(20, 1, 'GENDER', '男')],
    operation: 0,
  } as unknown as EditPreview['merge_conflicts'][number]

  it('names both sides by the entry each value comes from, though the merged value already sits on the kept entry', () => {
    vi.stubGlobal('useWikiDefinitions', () => ({
      definitions: ref([
        { type: 'CHARACTER', properties: [{ property: 'GENDER', label: '性别' }] },
      ]),
    }))
    const flow = {
      conflicts: ref([conflict]),
      choices: ref<Record<string, number>>({}),
      stateOf: (item: typeof conflict, id: number) =>
        item.values.find(value => value.id === id) ?? null,
      choose: vi.fn(),
    }
    const wrapper = mount(WikiMergeConflicts, {
      props: { flow: flow as never, preview: preview({ merge_conflicts: [conflict] }) },
    })
    expect(wrapper.text()).toContain('佐藤梢：女')
    expect(wrapper.text()).toContain('犬飼武彦：男')
    expect(conflictKey(conflict)).toBe('2|1|GENDER')
    wrapper.unmount()
  })

  it('reads a kept value that only the conflict carries', () => {
    const effects = effectsOf(
      preview({
        merge_conflicts: [conflict],
        withdrawn: [
          { statement_id: 20, entry_id: 1, reason: 'CONTRADICTED', kept: 10, operation: 0 },
        ],
      }),
    )
    expect(effects.withdrawn[0]?.kept?.text).toBe('女')
  })

  it('leaves out a value the person removes, which the list of changes already shows', () => {
    const effects = effectsOf(
      preview({
        withdrawn: [{ statement_id: 20, entry_id: 1, reason: null, kept: null, operation: 0 }],
      }),
    )
    expect(effects.withdrawn).toEqual([])
  })

  it('says which layer a merge is on when a character and its appearance share a name', () => {
    vi.stubGlobal('useWikiDefinitions', () => ({ definitions: ref([]) }))
    const named = (entry_id: number, type: string, label: string) => ({
      entry_id,
      type,
      label_before: label,
      label_after: label,
      statements: [],
    })
    const wrapper = mount(WikiSaveEffects, {
      props: {
        preview: preview({
          entries: [
            named(1, 'CHARACTER', '甲'),
            named(2, 'CHARACTER', '乙'),
            named(3, 'APPEARANCE', '甲'),
            named(4, 'APPEARANCE', '乙'),
          ] as never,
          refs: [
            { id: 5, label: '甲', type: 'GAME' },
            { id: 6, label: '乙', type: 'GAME' },
          ],
          merged: [
            { from: 3, into: 4, cause: 'operation', operation: 0 },
            { from: 1, into: 2, cause: 'orphan', operation: 0 },
            { from: 5, into: 6, cause: 'operation', operation: 1 },
          ],
        }),
      },
    })
    const lines = wrapper.findAll('li').map(item => item.find('span').text())
    expect(lines).toEqual(['出场角色「甲」并入「乙」', '角色「甲」并入「乙」', '「甲」并入「乙」'])
    expect(
      effectsOf(preview({ merged: [{ from: 2, into: 1, cause: 'operation', operation: 0 }] }))
        .merged[0]?.type,
    ).toBe('CHARACTER')
    wrapper.unmount()
  })

  it('leaves out the quotes for a withdrawn value that has no text, such as an image', () => {
    vi.stubGlobal('useWikiDefinitions', () => ({
      definitions: ref([{ type: 'CHARACTER', properties: [{ property: 'IMAGE', label: '立绘' }] }]),
    }))
    const wrapper = mount(WikiSaveEffects, {
      props: {
        preview: preview({
          entries: [
            {
              entry_id: 1,
              type: 'CHARACTER',
              label_before: '佐藤梢',
              label_after: '佐藤梢',
              statements: [{ before: state(30, 1, 'IMAGE', null, 5), after: null }],
            },
          ] as never,
          withdrawn: [
            { statement_id: 30, entry_id: 1, reason: 'DUPLICATE', kept: null, operation: 0 },
          ],
        }),
      },
    })
    expect(wrapper.text()).toContain('佐藤梢的立绘作废')
    expect(wrapper.text()).not.toContain('「」')
    wrapper.unmount()
  })
})
