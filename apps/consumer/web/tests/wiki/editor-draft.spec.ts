import { describe, expect, it } from 'vitest'
import {
  changeCount,
  dropCreated,
  emptyDraft,
  emptyValue,
  setValue,
  valueOf,
  type EntryStatement,
} from '~/features/wiki/editor/draft'
import { draftIdOf, refOf, toOperations } from '~/features/wiki/editor/operations'
import { propertyOf } from '~/features/wiki/editor/working'

const statement = (fields: Partial<EntryStatement>): EntryStatement =>
  ({
    ...emptyValue(),
    id: 1,
    property: 'ALIAS',
    status: 'ACTIVE',
    position: 0,
    spoiler: 'NONE',
    deprecation_reason: null,
    deprecation_note: null,
    citations: [],
    editor: { id: 1, name: 'a', nickname: null, avatar: null },
    ...fields,
  }) as EntryStatement

const alias = statement({ id: 11, text: 'つり乙' })
const old = statement({ id: 12, text: '月乙', status: 'DEPRECATED' })
const game = { id: 5, statements: [alias, old] }
const index = new Map(game.statements.map(item => [item.id, { entry: 5, statement: item }]))
const written = (draft: ReturnType<typeof emptyDraft>, statements = index) =>
  toOperations(draft, statements).operations

describe('toOperations', () => {
  it('sends only the fields of a value that changed, as a merge patch', () => {
    const draft = emptyDraft()
    draft.changed[11] = { ...valueOf(alias), text: 'つりおつ', reading: '' }
    expect(written(draft)).toEqual([{ op: 'change', statement: 11, value: { text: 'つりおつ' } }])
    draft.changed[11] = { ...valueOf(alias), part: '全年龄版' }
    expect(written(draft)).toEqual([
      { op: 'change', statement: 11, qualifiers: { part: '全年龄版' } },
    ])
  })

  it('keeps the person of a credit whose written name changed out of the patch', () => {
    const credit = statement({
      id: 21,
      property: 'CREDIT',
      text: '夏野 こおり',
      code: 'VOICE',
      target: { id: 9, type: 'PERSON', label: '田口 宏子' },
    })
    const draft = emptyDraft()
    draft.changed[21] = { ...valueOf(credit), text: '夏野こおり' }
    const [change] = written(draft, new Map([[21, { entry: 5, statement: credit }]]))
    expect(change).toEqual({ op: 'change', statement: 21, value: { text: '夏野こおり' } })
  })

  it('clears a field given as empty and points a link at an entry created in the same edit', () => {
    const credit = statement({
      id: 21,
      property: 'CREDIT',
      text: '原画',
      code: 'ARTIST',
      song: '曲',
      target: { id: 9, type: 'PERSON', label: '甲' },
    })
    const draft = emptyDraft()
    draft.created.push({ id: -1, type: 'PERSON' })
    draft.changed[21] = {
      ...valueOf(credit),
      song: '',
      target: { id: -1, type: 'PERSON', label: '乙' },
    }
    expect(written(draft, new Map([[21, { entry: 5, statement: credit }]]))).toEqual([
      { op: 'create', ref: 'n1', type: 'PERSON' },
      { op: 'change', statement: 21, value: { song: null, target: { ref: 'n1' } } },
    ])
  })

  it('merges a new value, a new order and a spoiler level of one value into one change', () => {
    const draft = emptyDraft()
    draft.changed[11] = { ...valueOf(alias), text: 'つりおつ', spoiler: 'MINOR' }
    draft.positions[11] = 2
    expect(written(draft)).toEqual([
      { op: 'change', statement: 11, value: { text: 'つりおつ' }, position: 2, spoiler: 'MINOR' },
    ])
  })

  it('clears the content of a value marked unknown', () => {
    const draft = emptyDraft()
    draft.changed[11] = { ...valueOf(alias), value_kind: 'UNKNOWN' }
    expect(written(draft)).toEqual([
      { op: 'change', statement: 11, value: { value_kind: 'UNKNOWN', text: null } },
    ])
    draft.changed = {}
    draft.added.push({
      id: -1,
      entry: 5,
      property: 'ALIAS',
      value: { ...emptyValue(), value_kind: 'UNKNOWN', text: '残り' },
    })
    expect(written(draft)).toEqual([
      { op: 'add', entry: 5, property: 'ALIAS', value: { value_kind: 'UNKNOWN' } },
    ])
  })

  it('adds a developer to the game and withdraws the same developer from a release in one edit', () => {
    const developer = statement({
      id: 31,
      property: 'CREDIT',
      text: 'Navel',
      code: 'DEVELOPER',
      target: { id: 400, type: 'ORGANIZATION', label: 'Navel' },
    })
    const draft = emptyDraft()
    draft.added.push({ id: -1, entry: 5, property: 'CREDIT', value: valueOf(developer) })
    draft.removed[31] = 'WRONG_ENTRY'
    draft.contradicting[31] = { url: ' https://navel.example/ ', excerpt: ' 開発 ' }
    expect(written(draft, new Map([[31, { entry: 7, statement: developer }]]))).toEqual([
      {
        op: 'add',
        entry: 5,
        property: 'CREDIT',
        value: { value_kind: 'VALUE', text: 'Navel', code: 'DEVELOPER', target: 400 },
      },
      {
        op: 'withdraw',
        statement: 31,
        reason: 'WRONG_ENTRY',
        evidence: [{ method: 'EXCERPT', url: 'https://navel.example/', excerpt: '開発' }],
      },
    ])
  })

  it('creates an entry by ref, adds to it and relocates a value into it', () => {
    const draft = emptyDraft()
    draft.created.push({ id: -1, type: 'PRODUCT' })
    draft.added.push({
      id: -2,
      entry: -1,
      property: 'INCLUDED_GAME',
      value: { ...emptyValue(), target: { id: 5, type: 'GAME', label: '甲' }, code: 'FULL' },
    })
    draft.moved[11] = -1
    expect(written(draft)).toEqual([
      { op: 'create', ref: 'n1', type: 'PRODUCT' },
      {
        op: 'add',
        entry: { ref: 'n1' },
        property: 'INCLUDED_GAME',
        value: { value_kind: 'VALUE', code: 'FULL', target: 5 },
      },
      { op: 'relocate', statement: 11, entry: { ref: 'n1' } },
    ])
    expect(changeCount(draft)).toBe(2)
  })

  it('changes a value it moves to another entry, and withdraws one moved there', () => {
    const draft = emptyDraft()
    draft.moved[11] = 7
    draft.changed[11] = { ...valueOf(alias), text: 'つりおつ' }
    expect(written(draft)).toEqual([
      { op: 'change', statement: 11, value: { text: 'つりおつ' } },
      { op: 'relocate', statement: 11, entry: 7 },
    ])
    draft.changed = {}
    draft.removed[11] = 'DUPLICATE'
    expect(written(draft)).toEqual([
      { op: 'relocate', statement: 11, entry: 7 },
      { op: 'withdraw', statement: 11, reason: 'DUPLICATE' },
    ])
  })

  it('qualifies a new value by a version created in the same edit', () => {
    const draft = emptyDraft()
    draft.created.push({ id: -1, type: 'PRODUCT' })
    draft.added.push({
      id: -2,
      entry: 5,
      property: 'ALIAS',
      value: {
        ...emptyValue(),
        text: '甲',
        versions: [
          { id: -1, type: 'PRODUCT', label: '新版' },
          { id: 8, type: 'PRODUCT', label: '旧版' },
        ],
      },
    })
    expect(written(draft)[1]).toEqual({
      op: 'add',
      entry: 5,
      property: 'ALIAS',
      value: { value_kind: 'VALUE', text: '甲' },
      qualifiers: { versions: [{ ref: 'n1' }, 8] },
    })
  })

  it('sends a title logo for a language as an image with that language', () => {
    const media = { id: 70, src: 'images/logo.webp', width: 751, height: 390 }
    const logo = statement({ id: 41, property: 'TITLE_LOGO', media } as Partial<EntryStatement>)
    const draft = emptyDraft()
    draft.added.push({
      id: -1,
      entry: 5,
      property: 'TITLE_LOGO',
      value: { ...emptyValue(), media: { ...media, id: 71 }, language: 'zh-Hans' },
    })
    draft.changed[41] = { ...valueOf(logo), language: 'en' }
    expect(written(draft, new Map([[41, { entry: 5, statement: logo }]]))).toEqual([
      {
        op: 'add',
        entry: 5,
        property: 'TITLE_LOGO',
        value: { value_kind: 'VALUE', media_id: 71 },
        qualifiers: { language: 'zh-Hans' },
      },
      { op: 'change', statement: 41, qualifiers: { language: 'en' } },
    ])
  })

  it('leaves a value set back to what it was out of the edit', () => {
    const draft = emptyDraft()
    draft.changed[11] = valueOf(alias)
    expect(written(draft)).toEqual([])
  })

  it('reinstates a value before changing it, and drops the change of a value it withdraws', () => {
    const draft = emptyDraft()
    draft.restored.push(12)
    draft.changed[12] = { ...valueOf(old), text: '月に寄りそう乙女の作法' }
    draft.changed[11] = { ...valueOf(alias), text: 'つりおつ' }
    draft.removed[11] = 'DUPLICATE'
    expect(written(draft)).toEqual([
      { op: 'reinstate', statement: 12 },
      { op: 'change', statement: 12, value: { text: '月に寄りそう乙女の作法' } },
      { op: 'withdraw', statement: 11, reason: 'DUPLICATE' },
    ])
  })

  it('withdraws a value as malformed without a source and leaves one without a reason out', () => {
    const draft = emptyDraft()
    draft.removed[11] = 'MALFORMED'
    draft.removed[12] = null
    expect(written(draft)).toEqual([{ op: 'withdraw', statement: 11, reason: 'MALFORMED' }])
  })

  it('rates an image, deletes an entry with its source and deletes one without', () => {
    const media = { id: 70, src: 'images/a.webp', width: 1, height: 1, sexual: 0, violence: 0 }
    const cover = statement({ id: 41, property: 'COVER', media } as Partial<EntryStatement>)
    const draft = emptyDraft()
    draft.rated[70] = { sexual: 2, violence: 0 }
    draft.deleted[8] = { url: ' https://a.example/ ', excerpt: ' 発売中止 ' }
    draft.deleted[9] = { url: '', excerpt: '' }
    expect(toOperations(draft, new Map([[41, { entry: 8, statement: cover }]]))).toEqual({
      operations: [
        { op: 'rate', media: 70, sexual: 2, violence: 0 },
        {
          op: 'delete',
          entry: 8,
          evidence: [{ method: 'EXCERPT', url: 'https://a.example/', excerpt: '発売中止' }],
        },
        { op: 'delete', entry: 9 },
      ],
      trace: [
        { entry: 8, property: null, value: null, evidence: null },
        { entry: 8, property: null, value: null, evidence: 'entry-8' },
        { entry: 9, property: null, value: null, evidence: 'entry-9' },
      ],
    })
  })

  it('traces every operation back to the entry, property and value it came from', () => {
    const draft = emptyDraft()
    draft.added.push({
      id: -3,
      entry: 5,
      property: 'ALIAS',
      value: { ...emptyValue(), text: '甲' },
    })
    draft.removed[11] = 'CONTRADICTED'
    expect(toOperations(draft, index).trace).toEqual([
      { entry: 5, property: 'ALIAS', value: -3, evidence: null },
      { entry: 5, property: 'ALIAS', value: 11, evidence: '11' },
    ])
  })
})

describe('refs', () => {
  it('turns a draft id into a ref and back', () => {
    expect(refOf(-4)).toEqual({ ref: 'n4' })
    expect(draftIdOf('n4')).toBe(-4)
    expect(draftIdOf('detach:3')).toBeNull()
    expect(draftIdOf(null)).toBeNull()
  })
})

describe('setValue and dropCreated', () => {
  it('drops a change set back to the stored value', () => {
    const draft = emptyDraft()
    setValue(draft, alias, 11, { ...valueOf(alias), text: '甲' })
    expect(draft.changed[11]?.text).toBe('甲')
    setValue(draft, alias, 11, valueOf(alias))
    expect(draft.changed).toEqual({})
  })

  it('takes back a created entry with its values, the character it made and the links to it', () => {
    const draft = emptyDraft()
    draft.created.push({ id: -1, type: 'CHARACTER' }, { id: -2, type: 'APPEARANCE' })
    draft.added.push(
      { id: -3, entry: -1, property: 'NAME', value: { ...emptyValue(), text: '甲' } },
      {
        id: -4,
        entry: -2,
        property: 'CHARACTER',
        value: { ...emptyValue(), target: { id: -1, type: 'CHARACTER', label: '甲' } },
      },
    )
    dropCreated(draft, -2)
    expect(draft.created).toEqual([])
    expect(draft.added).toEqual([])
  })

  it('takes back a detached character together with the pointer that moved to it', () => {
    const pointer = statement({
      id: 51,
      property: 'CHARACTER',
      target: { id: 300, type: 'CHARACTER', label: '甲' },
    })
    const draft = emptyDraft()
    draft.created.push({ id: -1, type: 'CHARACTER' })
    draft.changed[51] = { ...valueOf(pointer), target: { id: -1, type: 'CHARACTER', label: '甲' } }
    draft.changed[11] = {
      ...valueOf(alias),
      versions: [{ id: -1, type: 'PRODUCT', label: '新版' }],
    }
    dropCreated(draft, -1)
    expect(draft.changed[51]).toBeUndefined()
    expect(draft.changed[11]?.versions).toEqual([])
  })
})

describe('propertyOf', () => {
  it('marks changed, removed and restored values and keeps the deleted ones apart', () => {
    const draft = emptyDraft()
    draft.changed[11] = { ...valueOf(alias), text: 'つりおつ' }
    let view = propertyOf(game, 5, 'ALIAS', draft, index)
    expect(view.values.map(item => [item.id, item.state, item.value.text])).toEqual([
      [11, 'changed', 'つりおつ'],
    ])
    expect(view.values[0]?.before?.text).toBe('つり乙')
    expect(view.deprecated.map(item => item.id)).toEqual([12])

    draft.removed[11] = 'DUPLICATE'
    draft.restored.push(12)
    view = propertyOf(game, 5, 'ALIAS', draft, index)
    expect(view.values.map(item => [item.id, item.state])).toEqual([
      [11, 'removed'],
      [12, 'restored'],
    ])
    expect(view.deprecated).toEqual([])
  })
})
