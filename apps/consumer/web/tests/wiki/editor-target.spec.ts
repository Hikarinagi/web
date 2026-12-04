import type { H3Event } from 'h3'
import { describe, expect, it, vi } from 'vitest'
import type { EditableEntry } from '~/features/wiki/editor/draft'

const entries = new Map<number, EditableEntry>()

vi.mock('~~/server/utils/backend-api', () => ({
  fetchBackendData: vi.fn(
    async (_event: unknown, path: string, options: { path: { id: number } }) => {
      if (path !== '/api/v3/wiki/entries/{id}') return []
      return entries.get(options.path.id)
    },
  ),
}))

const { editorTarget } = await import('~~/server/utils/wiki-editor')

const entry = (
  id: number,
  type: EditableEntry['type'],
  links: [string, number, ('ACTIVE' | 'DEPRECATED')?][] = [],
) =>
  ({
    id,
    type,
    redirect_id: null,
    statements: links.map(([property, target, status = 'ACTIVE']) => ({
      property,
      status,
      target: { id: target },
    })),
  }) as unknown as EditableEntry

const event = {} as H3Event

describe('where an entry opened on its own is edited', () => {
  it('opens a form in the editor of its work, with its appearance above it in the side column', async () => {
    entries.set(30, entry(30, 'APPEARANCE', [['WORK', 1]]))
    expect(await editorTarget(event, entry(40, 'FORM', [['APPEARANCE', 30]]))).toBe(
      '/entries/1/edit/cast?side=30~40',
    )
  })

  it('leaves a form whose appearance is gone, or has no work, in its own editor', async () => {
    entries.set(31, entry(31, 'APPEARANCE'))
    expect(await editorTarget(event, entry(41, 'FORM', [['APPEARANCE', 31]]))).toBeNull()
    expect(
      await editorTarget(event, entry(42, 'FORM', [['APPEARANCE', 30, 'DEPRECATED']])),
    ).toBeNull()
  })

  it('opens an appearance beside the cast of its work', async () => {
    expect(await editorTarget(event, entry(30, 'APPEARANCE', [['WORK', 1]]))).toBe(
      '/entries/1/edit/cast?side=30',
    )
  })
})
