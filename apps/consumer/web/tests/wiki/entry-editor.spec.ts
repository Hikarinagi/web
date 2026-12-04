import { afterEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, shallowRef } from 'vue'
import { useEntryEditor } from '~/features/wiki/composables/useEntryEditor'
import type { EditableEntry, EditorDraft } from '~/features/wiki/editor/draft'

const entry = (id: number, type: EditableEntry['type'], spoiler: 'NONE' | 'MINOR' = 'NONE') =>
  ({
    id,
    type,
    label: `entry ${id}`,
    revision: 1,
    statements: [{ id: id * 10, property: 'NAME', text: `name ${id}`, spoiler, status: 'ACTIVE' }],
  }) as unknown as EditableEntry

const scopes: ReturnType<typeof effectScope>[] = []

async function flush() {
  for (let round = 0; round < 4; round++) {
    await nextTick()
    await Promise.resolve()
  }
}

function setup(served: Map<number, EditableEntry>) {
  const drafts = new Map<string, EditorDraft>()
  vi.stubGlobal('useRoute', () => ({ fullPath: '/entries/1/edit', query: {} }))
  vi.stubGlobal('useWikiDraftsStore', () => ({
    read: (key: string) => drafts.get(key) ?? null,
    update: () => {},
    show: () => {},
    discard: (key: string) => drafts.delete(key),
  }))
  const request = vi.fn(async (_path: string, options: { path: { id: number } }) => {
    const found = served.get(options.path.id)
    if (!found) throw new Error('missing')
    return found
  })
  vi.stubGlobal('hikariRequest', request)
  const page = shallowRef<EditableEntry[]>([entry(1, 'GAME'), entry(2, 'APPEARANCE')])
  const scope = effectScope()
  scopes.push(scope)
  const editor = scope.run(() =>
    useEntryEditor({
      key: 'edit:1',
      title: 'game',
      entries: () => page.value,
      definitions: [],
      root: 1,
    }),
  )!
  return { editor, page, request }
}

afterEach(() => {
  for (const scope of scopes.splice(0)) scope.stop()
  vi.unstubAllGlobals()
})

describe('entries borrowed by the editor', () => {
  it('are read again when the page reloads after a save, so a character shows what was just saved', async () => {
    const served = new Map([[3, entry(3, 'CHARACTER')]])
    const { editor, page, request } = setup(served)
    await editor.borrow(3)
    expect(editor.entries.value.get(3)?.statements[0]?.spoiler).toBe('NONE')

    served.set(3, entry(3, 'CHARACTER', 'MINOR'))
    page.value = [entry(1, 'GAME'), entry(2, 'APPEARANCE')]
    await flush()

    expect(request).toHaveBeenCalledTimes(2)
    expect(editor.entries.value.get(3)?.statements[0]?.spoiler).toBe('MINOR')
  })

  it('keep the copy they have when reading one again fails, and read nothing when none is borrowed', async () => {
    const served = new Map([[3, entry(3, 'CHARACTER')]])
    const { editor, page, request } = setup(served)
    page.value = [entry(1, 'GAME')]
    await flush()
    expect(request).not.toHaveBeenCalled()

    await editor.borrow(3)
    served.delete(3)
    page.value = [entry(1, 'GAME'), entry(2, 'APPEARANCE')]
    await flush()
    expect(request).toHaveBeenCalledTimes(2)
    expect(editor.entries.value.get(3)?.label).toBe('entry 3')
  })
})
