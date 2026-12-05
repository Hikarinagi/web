import type { ApiData } from '@hikarinagi/api-contract/v3'
import { HIKARI_BIZ_CODE } from '@hikarinagi/shared'
import type { EntryEditor } from '~/features/wiki/composables/useEntryEditor'
import type { EditOperation, EditPreview } from '~/features/wiki/editor/draft'
import { isApiError, isMaintenanceError, showApiErrorToast } from '~/utils/api/error'

export type EditResult = ApiData<'/api/v3/wiki/edits', 'post'>

export function editBody(editor: EntryEditor, operations: EditOperation[], watch?: boolean) {
  const draft = editor.draft.value
  return {
    operations,
    ...(watch === undefined ? {} : { watch }),
    base: Object.entries(draft.base).map(([entry, revision]) => ({
      entry_id: Number(entry),
      revision,
    })),
    ...(draft.note.trim() ? { note: draft.note.trim() } : {}),
    ...(draft.basis.url.trim() || draft.basis.media.length
      ? {
          basis: {
            url: draft.basis.url.trim() || null,
            media: draft.basis.media.map(item => item.id),
          },
        }
      : {}),
  }
}

const refused = (error: unknown): EditPreview['violations'] | null => {
  const violations = isApiError(error) ? error.details?.violations : undefined
  return Array.isArray(violations) ? (violations as EditPreview['violations']) : null
}

export function useSaveFlow(
  editor: EntryEditor,
  saved: (result?: EditResult) => Promise<void> | void,
) {
  const watching = useLocalStorage('hikari-wiki-watch-on-save', true, { initOnMounted: true })
  const check = shallowRef<EditPreview | null>(null)
  const checking = ref(false)
  const saving = ref(false)
  const bus = useWikiSavedBus()
  const nav = usePageNav()

  async function inspect() {
    const { operations, trace } = editor.operations()
    if (!operations.length) {
      check.value = null
      editor.checked.value = null
      return
    }
    checking.value = true
    try {
      const preview = await hikariRequest('/api/v3/wiki/edits/previews', {
        method: 'POST',
        body: editBody(editor, operations),
        toast: false,
      })
      check.value = preview
      editor.checked.value = { preview, trace }
    } catch {
      check.value = null
    } finally {
      checking.value = false
    }
  }

  async function save() {
    saving.value = true
    const { operations, trace } = editor.operations()
    try {
      const result = await hikariRequest('/api/v3/wiki/edits', {
        method: 'POST',
        body: editBody(editor, operations, watching.value),
        toast: false,
      })
      editor.discard()
      bus.emit(result.entries)
      check.value = null
      await nav.query({ save: null, undone: null, saved: String(result.edit_id) }, 'replace')
      await saved(result)
      return true
    } catch (error) {
      const violations = refused(error)
      if (violations)
        editor.checked.value = {
          preview: { violations, entries: check.value?.entries ?? [], locked: [] },
          trace,
        }
      const shown =
        violations && isApiError(error) && error.code === HIKARI_BIZ_CODE.WIKI_CONSTRAINT_VIOLATED
      if (isApiError(error) && !shown && !isMaintenanceError(error)) showApiErrorToast(error)
      return false
    } finally {
      saving.value = false
    }
  }

  return { watching, check, checking, saving, inspect, save }
}
