import { describe, expect, it } from 'vitest'
import {
  emptyDraft,
  emptyValue,
  type EntryDefinition,
  type EntryStatement,
  type PropertyDefinition,
} from '~/features/wiki/editor/draft'
import { problemsOf, valueCheck } from '~/features/wiki/editor/problems'

const definition = {
  type: 'PRODUCT',
  label: '发行版本',
  properties: [
    { property: 'TITLE', shape: 'verbatim', required: true },
    { property: 'JAN', shape: 'identifier', required: false },
    { property: 'RELEASE_DATE', shape: 'date', required: false },
    { property: 'CREDIT', shape: 'credit', required: false },
  ],
} as unknown as EntryDefinition
const definitions = new Map([['PRODUCT' as const, definition]])
const title = {
  ...emptyValue(),
  id: 11,
  property: 'TITLE',
  status: 'ACTIVE',
  position: 0,
  text: '通常版',
} as EntryStatement
const product = { id: 5, statements: [title] }
const index = new Map([[11, { entry: 5, statement: title }]])
const messages = (draft: ReturnType<typeof emptyDraft>) =>
  problemsOf(draft, [{ id: 5, type: 'PRODUCT', entry: product }], definitions, index).map(
    item => item.message,
  )

describe('problemsOf', () => {
  it('stops a save that leaves a deleted value without a reason, and leaves required values to the write layer', () => {
    const draft = emptyDraft()
    draft.removed[11] = null
    expect(messages(draft)).toEqual(['请选择删除原因'])
    draft.removed[11] = 'MALFORMED'
    expect(messages(draft)).toEqual([])
  })

  it('checks only what the inputs themselves cannot tell, and leaves the format of each property to the write layer', () => {
    const draft = emptyDraft()
    draft.added.push(
      { id: -1, entry: 5, property: 'JAN', value: { ...emptyValue(), text: '45821729' } },
      { id: -2, entry: 5, property: 'RELEASE_DATE', value: { ...emptyValue(), date: '秋' } },
      { id: -3, entry: 5, property: 'CREDIT', value: { ...emptyValue(), text: '甲' } },
      { id: -4, entry: 5, property: 'JAN', value: emptyValue() },
    )
    expect(messages(draft)).toEqual(['还没有填写', '日期应写成 2026-10-04、2026-10 或 2026'])
  })

  it('passes a change that only fixes a value', () => {
    const draft = emptyDraft()
    draft.changed[11] = { ...emptyValue(), text: '初回限定版' }
    expect(messages(draft)).toEqual([])
  })

  it('asks for the role of a filled credit that has none, and not for an empty one', () => {
    const draft = emptyDraft()
    draft.added.push(
      { id: -1, entry: 5, property: 'CREDIT', value: { ...emptyValue(), text: '甲' } },
      { id: -2, entry: 5, property: 'CREDIT', value: { ...emptyValue(), code: 'PUBLISHER' } },
    )
    const definitions = new Map([
      [
        'PRODUCT' as const,
        {
          ...definition,
          properties: [{ property: 'CREDIT', shape: 'credit', codes: ['PUBLISHER', 'LOCALIZER'] }],
        } as unknown as EntryDefinition,
      ],
    ])
    expect(
      problemsOf(draft, [{ id: 5, type: 'PRODUCT', entry: product }], definitions, index).map(
        item => [item.id, item.message],
      ),
    ).toEqual([
      [-1, '请选择职务'],
      [-2, '还没有填写'],
    ])
  })
})

const definitionsOf = (...entries: [string, string, Record<string, unknown>[]][]) =>
  new Map(
    entries.map(([type, label, properties]) => [
      type as EntryDefinition['type'],
      { type, label, properties } as unknown as EntryDefinition,
    ]),
  )
const link = {
  property: 'EXTERNAL_LINK',
  label: '外部链接',
  shape: 'identifier',
  codes: ['VNDB', 'BANGUMI'],
  optional_code: false,
} as unknown as PropertyDefinition
const channel = {
  property: 'CHANNEL_CODE',
  label: '销售渠道编号',
  shape: 'identifier',
  codes: ['STEAM', 'DLSITE'],
  optional_code: false,
} as unknown as PropertyDefinition
const sites = definitionsOf(['GAME', '游戏', [link]], ['PRODUCT', '发行版本', [channel]])

describe('valueCheck', () => {
  const steam = 'https://store.steampowered.com/app/4270390/D1ALogue/'

  it('names where a store page belongs when it is pasted into the external links of a game', () => {
    expect(valueCheck(link, { ...emptyValue(), text: steam }, sites)).toEqual({
      field: 'text',
      message: 'Steam 的链接记在发行版本的销售渠道编号中',
      elsewhere: { type: 'PRODUCT', property: 'CHANNEL_CODE', code: 'STEAM', text: '4270390' },
    })
  })

  it('asks for the number alone when a whole address is left in a numbered item', () => {
    const search = 'https://store.steampowered.com/search/?term=a'
    expect(valueCheck(channel, { ...emptyValue(), code: 'STEAM', text: search }, sites)).toEqual({
      field: 'text',
      message: '请只填写编号，不写整条网址',
      elsewhere: null,
    })
    expect(
      valueCheck(link, { ...emptyValue(), text: 'https://d1alogue.example.com/' }, sites),
    ).toMatchObject({ field: 'text', message: '请只填写编号，不写整条网址' })
  })

  it('asks for the category the select of each item names once the value has content', () => {
    expect(valueCheck(link, { ...emptyValue(), text: 'v17' }, sites)).toEqual({
      field: 'code',
      message: '请选择种类',
      elsewhere: null,
    })
    expect(valueCheck(link, emptyValue(), sites)).toBeNull()
    expect(valueCheck(link, { ...emptyValue(), code: 'VNDB', text: 'v17' }, sites)).toBeNull()
    const relation = {
      property: 'GAME_RELATION',
      shape: 'entry',
      codes: ['SEQUEL'],
      optional_code: false,
    } as unknown as PropertyDefinition
    const included = { ...relation, property: 'INCLUDED_GAME', optional_code: true }
    const target = { id: 9, type: 'GAME' as const, label: '乙' }
    expect(valueCheck(relation, { ...emptyValue(), target }, sites)?.message).toBe('请选择关系')
    expect(valueCheck(included, { ...emptyValue(), target }, sites)).toBeNull()
  })
})
