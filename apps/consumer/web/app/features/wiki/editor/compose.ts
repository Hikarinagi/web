import type { EntryEditor } from '~/features/wiki/composables/useEntryEditor'
import {
  emptyValue,
  type EditableEntry,
  type EditOperation,
  type EntryStatement,
  type ValueDraft,
} from './draft'

type EntryType = EditableEntry['type']
type Property = EntryStatement['property']
type Ref = NonNullable<ValueDraft['target']>

export type ComposeEditor = Pick<
  EntryEditor,
  | 'create'
  | 'add'
  | 'set'
  | 'property'
  | 'entries'
  | 'draft'
  | 'definitions'
  | 'erase'
  | 'uncreate'
  | 'borrow'
>

export function composer(editor: ComposeEditor) {
  const live = (entry: number, property: Property) =>
    editor
      .property(entry, property)
      .values.filter(item => item.state !== 'removed' && item.state !== 'moved_out')
  const values = (entry: number, property: Property) =>
    live(entry, property).map(item => item.value)
  const first = (entry: number, property: Property) => values(entry, property)[0] ?? null
  const named = (entry: number) => values(entry, 'NAME').filter(item => item.text?.trim())

  function entriesOf(type: EntryType): Pick<EditableEntry, 'id' | 'type'>[] {
    const loaded = [...editor.entries.value.values()].filter(entry => entry.type === type)
    const created = editor.draft.value.created.filter(entry => entry.type === type)
    return [...loaded, ...created]
  }

  function referenced(id: number) {
    const draft = editor.draft.value
    return (
      draft.added.some(item => item.value.target?.id === id) ||
      Object.values(draft.changed).some(value => value.target?.id === id)
    )
  }

  function create(type: EntryType, fields: [Property, Partial<ValueDraft>][]) {
    const id = editor.create(type)
    for (const [property, value] of fields) editor.add(id, property, { ...emptyValue(), ...value })
    return id
  }

  function releasesOf(game: number) {
    return entriesOf('PRODUCT').filter(entry =>
      live(entry.id, 'INCLUDED_GAME').some(item => item.value.target?.id === game),
    )
  }

  function release(game: Ref) {
    return create('PRODUCT', [
      ['INCLUDED_GAME', { target: game }],
      ['TITLE', { text: first(game.id, 'TITLE')?.text ?? game.label }],
    ])
  }

  function copy(source: number, type: EntryType) {
    const definition = editor.definitions.value.get(type)
    const id = editor.create(type)
    for (const property of definition?.properties ?? []) {
      if (property.unique) continue
      for (const value of values(source, property.property))
        editor.add(id, property.property, value)
    }
    return id
  }

  function cast(work: Ref, character?: { ref: Ref; name: string | null }) {
    if (character)
      return create('APPEARANCE', [
        ['WORK', { target: work }],
        ['CHARACTER', { target: character.ref }],
        ...(character.name
          ? [['NAME', { text: character.name }] as [Property, Partial<ValueDraft>]]
          : []),
      ])
    const created = editor.create('CHARACTER')
    return create('APPEARANCE', [
      ['WORK', { target: work }],
      ['CHARACTER', { target: { id: created, type: 'CHARACTER', label: '' } }],
    ])
  }

  function attach(appearance: number, character: Ref) {
    const current = live(appearance, 'CHARACTER')[0]
    const previous = current?.value.target ?? null
    if (!current || previous?.id === character.id) return
    if (appearance < 0 && previous && previous.id < 0)
      for (const name of named(previous.id)) editor.add(appearance, 'NAME', name)
    editor.set(current.id, { ...current.value, target: character })
    if (previous && previous.id < 0 && !referenced(previous.id)) editor.uncreate(previous.id)
  }

  async function detach(appearance: number) {
    const current = live(appearance, 'CHARACTER')[0]
    const character = current?.value.target
    if (!current || !character) return null
    const own = named(appearance)
    const names =
      own.length || character.id < 0 || !(await editor.borrow(character.id))
        ? own
        : named(character.id)
    const id = editor.create('CHARACTER')
    for (const name of names)
      editor.add(id, 'NAME', {
        ...emptyValue(),
        text: name.text,
        reading: name.reading,
        language: name.language,
        spoiler: name.spoiler,
      })
    editor.set(current.id, {
      ...current.value,
      target: { id, type: 'CHARACTER', label: names[0]?.text ?? '' },
    })
    return id
  }

  function detachedOf(appearance: number) {
    const target = first(appearance, 'CHARACTER')?.target
    return appearance > 0 && target && target.id < 0 ? target.id : null
  }

  function erase(entry: number, on: boolean) {
    if (entry > 0) editor.erase(entry, on)
    else if (on) editor.uncreate(entry)
  }

  function person(name: string): Ref {
    const id = create('PERSON', [['NAME', { text: name }]])
    return { id, type: 'PERSON', label: name }
  }

  return {
    values,
    first,
    entriesOf,
    releasesOf,
    create,
    release,
    copy,
    cast,
    attach,
    detach,
    detachedOf,
    erase,
    person,
  }
}

export function mergeOperations(from: number, into: number, keep: number[]): EditOperation[] {
  return [{ op: 'merge', from, into, ...(keep.length ? { keep } : {}) }]
}
