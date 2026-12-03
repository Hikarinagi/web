import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
import { emptyValue, type EditableEntry } from '~/features/wiki/editor/draft'
import type { RelationRow } from '~/features/wiki/editor/relations'
import type { WikiSearchItem } from '~/features/wiki/entries'

type Property = EditableEntry['statements'][number]['property']

const STATES: Record<string, RelationRow['state'] | undefined> = {
  same: 'same',
  changed: 'changed',
  added: 'added',
  moved_in: 'added',
  removed: 'removed',
}

export function usePropertyRelations(work: () => Pick<EditableEntry, 'id'>, property: Property) {
  const editor = inject(ENTRY_EDITOR)!
  const rows = computed<RelationRow[]>(() =>
    editor.property(work().id, property).values.flatMap(value => {
      const state = STATES[value.state]
      const other = value.value.target
      if (!state || !other) return []
      return [
        {
          key: String(value.id),
          side: 'held' as const,
          holder: work().id,
          id: value.id,
          other,
          code: value.value.code,
          period: {
            period_from: value.value.period_from,
            period_from_precision: value.value.period_from_precision,
            period_to: value.value.period_to,
            period_to_precision: value.value.period_to_precision,
          },
          state,
          undo: state === 'same' ? [] : [value.id],
        },
      ]
    }),
  )

  function kind(row: RelationRow, code: string) {
    const value = editor.property(work().id, property).values.find(item => item.id === row.id)
    if (value) editor.set(row.id, { ...value.value, code })
  }

  function remove(row: RelationRow) {
    if (row.state === 'added') editor.revert(row.id)
    else editor.remove(row.id)
  }

  function undo(row: RelationRow) {
    for (const id of row.undo) editor.revert(id)
  }

  function add(item: WikiSearchItem, code: string | null) {
    editor.add(work().id, property, {
      ...emptyValue(),
      target: { id: item.id, type: item.type, label: item.label },
      code,
    })
  }

  return { rows, kind, remove, undo, add }
}
