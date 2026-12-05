import { ENTRY_EDITOR } from '~/features/wiki/composables/useEntryEditor'
import type { PropertyDefinition } from '~/features/wiki/editor/draft'
import { valueCheck } from '~/features/wiki/editor/problems'
import type { WorkingValue } from '~/features/wiki/editor/working'

export interface FieldInvalid {
  code: boolean
  text: boolean
}

export function useValueCheck(
  item: () => WorkingValue,
  definition: () => PropertyDefinition,
  entry: () => number,
) {
  const editor = inject(ENTRY_EDITOR)!
  const check = computed(() => {
    const { state, value } = item()
    return state === 'same' || state === 'removed' || state === 'moved_out'
      ? null
      : valueCheck(definition(), value, editor.definitions.value)
  })
  const invalid = computed<FieldInvalid>(() => {
    const fields = new Set(
      editor.issues.value.filter(issue => issue.value === item().id).map(issue => issue.field),
    )
    return {
      code: check.value?.field === 'code' || fields.has('value.code'),
      text: check.value?.field === 'text' || fields.has('value.text'),
    }
  })
  const moved = computed(() => {
    const elsewhere = check.value?.elsewhere
    return elsewhere && editor.typeOf(entry()) === 'GAME' && elsewhere.type === 'PRODUCT'
      ? elsewhere
      : null
  })
  return { message: computed(() => check.value?.message ?? null), invalid, moved }
}
