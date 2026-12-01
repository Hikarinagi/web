import { mergeOperations } from '~/features/wiki/editor/compose'
import type { EditableEntry, EditPreview } from '~/features/wiki/editor/draft'

type Conflict = EditPreview['merge_conflicts'][number]
type Side = Pick<EditableEntry, 'id' | 'revision'>

export const conflictKey = (conflict: Conflict) =>
  `${conflict.from}|${conflict.into}|${conflict.property}`

export function useMergeFlow(data: () => { kept: Side; merged: Side; preview: EditPreview }) {
  const choices = ref<Record<string, number>>({})
  const check = shallowRef<EditPreview>(data().preview)
  const checking = ref(false)
  const submitting = ref(false)
  const bus = useWikiSavedBus()
  const nav = usePageNav()

  const conflicts = computed(() => data().preview.merge_conflicts)
  const stateOf = (id: number) =>
    data()
      .preview.entries.flatMap(entry => entry.statements)
      .map(pair => pair.before ?? pair.after)
      .find(state => state?.id === id) ?? null
  const operations = computed(() => {
    const { kept, merged } = data()
    const keep = conflicts.value.flatMap(conflict => {
      const id = choices.value[conflictKey(conflict)]
      return id === undefined ? [] : [id]
    })
    return mergeOperations(merged.id, kept.id, keep)
  })
  const body = (note?: string) => {
    const { kept, merged } = data()
    return {
      operations: operations.value,
      base: [kept, merged].map(entry => ({ entry_id: entry.id, revision: entry.revision })),
      ...(note ? { note } : {}),
    }
  }
  const chosen = computed(() =>
    conflicts.value.every(conflict => conflictKey(conflict) in choices.value),
  )
  const ready = computed(
    () => chosen.value && !checking.value && !check.value.violations.length && !submitting.value,
  )

  watch(
    () => data().merged.id,
    () => {
      choices.value = {}
      check.value = data().preview
    },
  )

  watchDebounced(
    operations,
    async () => {
      if (!chosen.value) return
      checking.value = true
      try {
        check.value = await hikariRequest('/api/v3/wiki/edits/previews', {
          method: 'POST',
          body: body(),
          toast: false,
        })
      } finally {
        checking.value = false
      }
    },
    { debounce: 300, deep: true },
  )

  function choose(conflict: Conflict, keep: number) {
    choices.value = { ...choices.value, [conflictKey(conflict)]: keep }
  }

  async function merge(note: string) {
    if (!ready.value) return
    submitting.value = true
    try {
      const result = await hikariRequest('/api/v3/wiki/edits', {
        method: 'POST',
        body: body(note.trim() || undefined),
      })
      bus.emit(result.entries)
      await nav.finish(`/entries/${data().kept.id}/edit?saved=${result.edit_id}`)
    } finally {
      submitting.value = false
    }
  }

  return { choices, check, checking, submitting, conflicts, chosen, ready, stateOf, choose, merge }
}
