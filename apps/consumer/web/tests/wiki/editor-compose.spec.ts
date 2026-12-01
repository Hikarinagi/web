import { describe, expect, it } from 'vitest'
import { composer, mergeOperations, type ComposeEditor } from '~/features/wiki/editor/compose'
import {
  dropCreated,
  emptyDraft,
  emptyValue,
  setValue,
  type EditableEntry,
  type EntryDefinition,
  type EntryStatement,
  type Statements,
} from '~/features/wiki/editor/draft'
import { toOperations } from '~/features/wiki/editor/operations'
import { propertyOf } from '~/features/wiki/editor/working'

const statement = (fields: Partial<EntryStatement>): EntryStatement =>
  ({
    ...emptyValue(),
    id: 1,
    property: 'NAME',
    status: 'ACTIVE',
    position: 0,
    spoiler: 'NONE',
    deprecation_reason: null,
    deprecation_note: null,
    citations: [],
    editor: { id: 1, name: 'a', nickname: null, avatar: null },
    ...fields,
  }) as EntryStatement

const entry = (id: number, type: EditableEntry['type'], statements: EntryStatement[]) =>
  ({ id, type, label: '', revision: 1, statements }) as unknown as EditableEntry

const work = { id: 5, type: 'GAME' as const, label: '月に寄りそう乙女の作法' }

function fake(entries: EditableEntry[], remote: EditableEntry[] = [], definitions = new Map()) {
  const draft = emptyDraft()
  const all = new Map(entries.map(item => [item.id, item]))
  let next = -1
  const statements = (): Statements =>
    new Map(
      [...all.values()].flatMap(item =>
        item.statements.map(value => [value.id, { entry: item.id, statement: value }] as const),
      ),
    )
  const editor = {
    draft: { value: draft },
    entries: { value: all },
    definitions: { value: definitions },
    create(type: EditableEntry['type']) {
      const id = next--
      draft.created.push({ id, type })
      return id
    },
    add(owner: number, property: EntryStatement['property'], value: ReturnType<typeof emptyValue>) {
      const id = next--
      draft.added.push({ id, entry: owner, property, value })
      return id
    },
    set(id: number, value: ReturnType<typeof emptyValue>) {
      setValue(draft, statements().get(id)?.statement, id, value)
    },
    property(owner: number, property: EntryStatement['property']) {
      return propertyOf(all.get(owner) ?? null, owner, property, draft, statements())
    },
    erase(owner: number, on: boolean) {
      draft.deleted = on
        ? { ...draft.deleted, [owner]: { url: '', excerpt: '' } }
        : Object.fromEntries(Object.entries(draft.deleted).filter(([key]) => Number(key) !== owner))
    },
    uncreate(id: number) {
      dropCreated(draft, id)
    },
    async borrow(id: number) {
      const found = remote.find(item => item.id === id) ?? null
      if (found) all.set(id, found)
      return found
    },
  }
  return {
    parts: composer(editor as unknown as ComposeEditor),
    draft,
    operations: () => toOperations(draft, statements()).operations,
  }
}

describe('composer', () => {
  it('adds a new character to a game with its appearance in one edit', () => {
    const { parts, operations, draft } = fake([])
    const appearance = parts.cast(work)
    const character = draft.created.find(item => item.type === 'CHARACTER')!.id
    draft.added.push({
      id: -9,
      entry: character,
      property: 'NAME',
      value: { ...emptyValue(), text: '桜小路ルナ' },
    })
    expect(appearance).toBeLessThan(0)
    expect(operations()).toEqual([
      { op: 'create', ref: 'n1', type: 'CHARACTER' },
      { op: 'create', ref: 'n2', type: 'APPEARANCE' },
      {
        op: 'add',
        entry: { ref: 'n2' },
        property: 'WORK',
        value: { value_kind: 'VALUE', target: 5 },
      },
      {
        op: 'add',
        entry: { ref: 'n2' },
        property: 'CHARACTER',
        value: { value_kind: 'VALUE', target: { ref: 'n1' } },
      },
      {
        op: 'add',
        entry: { ref: 'n1' },
        property: 'NAME',
        value: { value_kind: 'VALUE', text: '桜小路ルナ' },
      },
    ])
  })

  it('adds an appearance of a character already recorded for another work', () => {
    const { parts, operations } = fake([])
    parts.cast(work, { ref: { id: 300, type: 'CHARACTER', label: 'ルナ' }, name: '桜小路ルナ' })
    expect(operations()).toEqual([
      { op: 'create', ref: 'n1', type: 'APPEARANCE' },
      {
        op: 'add',
        entry: { ref: 'n1' },
        property: 'WORK',
        value: { value_kind: 'VALUE', target: 5 },
      },
      {
        op: 'add',
        entry: { ref: 'n1' },
        property: 'CHARACTER',
        value: { value_kind: 'VALUE', target: 300 },
      },
      {
        op: 'add',
        entry: { ref: 'n1' },
        property: 'NAME',
        value: { value_kind: 'VALUE', text: '桜小路ルナ' },
      },
    ])
  })

  it('points an appearance at the character of another work by changing only its character', () => {
    const pointer = statement({
      id: 51,
      property: 'CHARACTER',
      target: { id: 300, type: 'CHARACTER', label: '甲' },
    })
    const { parts, operations } = fake([entry(40, 'APPEARANCE', [pointer])])
    parts.attach(40, { id: 400, type: 'CHARACTER', label: '乙' })
    expect(operations()).toEqual([{ op: 'change', statement: 51, value: { target: 400 } }])
    parts.attach(40, { id: 300, type: 'CHARACTER', label: '甲' })
    expect(operations()).toEqual([])
  })

  it('moves the name typed on a new character to the appearance when it joins an existing one', () => {
    const { parts, operations, draft } = fake([])
    const appearance = parts.cast(work)
    const character = draft.created.find(item => item.type === 'CHARACTER')!.id
    draft.added.push({
      id: -9,
      entry: character,
      property: 'NAME',
      value: { ...emptyValue(), text: 'ルナ' },
    })
    parts.attach(appearance, { id: 300, type: 'CHARACTER', label: 'ルナ' })
    expect(draft.created.map(item => item.type)).toEqual(['APPEARANCE'])
    expect(operations()).toEqual([
      { op: 'create', ref: 'n2', type: 'APPEARANCE' },
      {
        op: 'add',
        entry: { ref: 'n2' },
        property: 'WORK',
        value: { value_kind: 'VALUE', target: 5 },
      },
      {
        op: 'add',
        entry: { ref: 'n2' },
        property: 'CHARACTER',
        value: { value_kind: 'VALUE', target: 300 },
      },
      {
        op: 'add',
        entry: { ref: 'n2' },
        property: 'NAME',
        value: { value_kind: 'VALUE', text: 'ルナ' },
      },
    ])
  })

  it('detaches an appearance as a new character named as the appearance, and takes it back', async () => {
    const pointer = statement({
      id: 51,
      property: 'CHARACTER',
      target: { id: 300, type: 'CHARACTER', label: '甲' },
    })
    const name = statement({ id: 52, text: '小倉朝日', reading: 'おぐらあさひ' })
    const { parts, operations, draft } = fake([entry(40, 'APPEARANCE', [pointer, name])])
    const character = await parts.detach(40)
    expect(parts.detachedOf(40)).toBe(character)
    expect(operations()).toEqual([
      { op: 'create', ref: 'n1', type: 'CHARACTER' },
      {
        op: 'add',
        entry: { ref: 'n1' },
        property: 'NAME',
        value: { value_kind: 'VALUE', text: '小倉朝日', reading: 'おぐらあさひ' },
      },
      { op: 'change', statement: 51, value: { target: { ref: 'n1' } } },
    ])
    dropCreated(draft, character!)
    expect(operations()).toEqual([])
    expect(parts.detachedOf(40)).toBeNull()
  })

  it('names a detached character after its character when the appearance has no name of its own', async () => {
    const pointer = statement({
      id: 51,
      property: 'CHARACTER',
      target: { id: 300, type: 'CHARACTER', label: '甲' },
    })
    const known = entry(300, 'CHARACTER', [statement({ id: 61, text: '大蔵遊星' })])
    const { parts, operations } = fake([entry(40, 'APPEARANCE', [pointer])], [known])
    await parts.detach(40)
    expect(operations()[1]).toEqual({
      op: 'add',
      entry: { ref: 'n1' },
      property: 'NAME',
      value: { value_kind: 'VALUE', text: '大蔵遊星' },
    })
  })

  it('creates a person in place for a credit and names it', () => {
    const { parts, operations } = fake([])
    const person = parts.person('西又葵')
    expect(person).toEqual({ id: -1, type: 'PERSON', label: '西又葵' })
    expect(operations()).toEqual([
      { op: 'create', ref: 'n1', type: 'PERSON' },
      {
        op: 'add',
        entry: { ref: 'n1' },
        property: 'NAME',
        value: { value_kind: 'VALUE', text: '西又葵' },
      },
    ])
  })

  it('copies the values of a release except the unique ones', () => {
    const definitions = new Map([
      [
        'PRODUCT',
        {
          type: 'PRODUCT',
          properties: [
            { property: 'TITLE', unique: null },
            { property: 'JAN', unique: 'site' },
          ],
        } as unknown as EntryDefinition,
      ],
    ])
    const release = entry(8, 'PRODUCT', [
      statement({ id: 81, property: 'TITLE', text: '通常版' }),
      statement({ id: 82, property: 'JAN', text: '4580000000000' }),
    ])
    const { parts, operations } = fake([release], [], definitions)
    parts.copy(8, 'PRODUCT')
    expect(operations()).toEqual([
      { op: 'create', ref: 'n1', type: 'PRODUCT' },
      {
        op: 'add',
        entry: { ref: 'n1' },
        property: 'TITLE',
        value: { value_kind: 'VALUE', text: '通常版' },
      },
    ])
  })

  it('deletes a recorded entry and takes back one created in the edit', () => {
    const { parts, operations } = fake([entry(8, 'PRODUCT', [])])
    const created = parts.create('PRODUCT', [['TITLE', { text: '限定版' }]])
    parts.erase(created, true)
    parts.erase(8, true)
    expect(operations()).toEqual([{ op: 'delete', entry: 8 }])
    parts.erase(8, false)
    expect(operations()).toEqual([])
  })
})

describe('mergeOperations', () => {
  it('merges in one operation that names the values kept where both sides clash', () => {
    expect(mergeOperations(9, 5, [91, 74])).toEqual([
      { op: 'merge', from: 9, into: 5, keep: [91, 74] },
    ])
    expect(mergeOperations(9, 5, [])).toEqual([{ op: 'merge', from: 9, into: 5 }])
  })
})
