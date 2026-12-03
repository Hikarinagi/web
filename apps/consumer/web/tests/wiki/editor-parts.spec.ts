import { describe, expect, it } from 'vitest'
import { emptyDraft, emptyValue } from '~/features/wiki/editor/draft'
import { changedParts, partOf } from '~/features/wiki/editor/parts'
import { reviewCount, type ReviewGroup } from '~/features/wiki/editor/review'
import {
  editorPath,
  pickOf,
  pickQuery,
  sideOf,
  sideQuery,
  type EditorPick,
} from '~/features/wiki/editor/route'

describe('partOf', () => {
  it('puts each value of a game tab under the part that shows it', () => {
    expect(partOf('GAME', 'GAME', 'TITLE')).toBe('basic')
    expect(partOf('GAME', 'GAME', 'SAMPLE_IMAGE')).toBe('images')
    expect(partOf('GAME', 'GAME', 'TITLE_LOGO')).toBe('images')
    expect(partOf('GAME', 'PRODUCT', 'COVER')).toBe('releases')
    expect(partOf('GAME', 'PRODUCT', 'PRICE')).toBe('releases')
    expect(partOf('GAME', 'APPEARANCE', 'NAME')).toBe('cast')
    expect(partOf('GAME', 'GAME', 'CREDIT')).toBe('credits')
    expect(partOf('GAME', 'GAME', 'GAME_RELATION')).toBe('relations')
    expect(partOf('SERIES', 'BOOK', 'ISBN')).toBe('volumes')
    expect(partOf('SERIES', 'SERIES', 'CREDIT')).toBe('credits')
  })
})

describe('changedParts', () => {
  const row = (id: number, property: string) =>
    ({ id, property, value: emptyValue() }) as unknown as ReviewGroup['rows'][number]

  it('counts the changes of a tab part by part, a created entry once where it is shown', () => {
    const groups: ReviewGroup[] = [
      { id: 1, type: 'GAME', created: false, rows: [row(11, 'TITLE'), row(12, 'CREDIT')] },
      { id: 2, type: 'PRODUCT', created: false, rows: [row(21, 'PRICE'), row(-1, 'COVER')] },
      { id: -2, type: 'APPEARANCE', created: true, rows: [row(-3, 'WORK'), row(-4, 'NAME')] },
      { id: -5, type: 'CHARACTER', created: true, rows: [row(-6, 'NAME')] },
      { id: 30, type: 'CHARACTER', created: false, rows: [row(31, 'BIRTHDAY')] },
      { id: -7, type: 'PERSON', created: true, rows: [row(-8, 'NAME')] },
    ]
    const draft = emptyDraft()
    const parts = changedParts('GAME', 1, groups, draft)
    expect(parts).toEqual({ basic: 1, credits: 2, releases: 2, cast: 3 })
    expect(Object.values(parts).reduce((sum, count) => sum + count, 0)).toBe(
      reviewCount(groups, draft, 'GAME'),
    )
  })
})

describe('editorPath', () => {
  it('reads the part and the selected entries from the address', () => {
    expect(editorPath('GAME', [], {})).toMatchObject({
      part: 'basic',
      selection: [],
      panel: null,
    })
    expect(editorPath('GAME', ['releases', '61022'], {})).toMatchObject({
      part: 'releases',
      selection: [61022],
      panel: null,
    })
    expect(editorPath('SERIES', ['volumes', '7', '-2'], {})).toMatchObject({
      part: 'volumes',
      selection: [7, -2],
      panel: null,
    })
    expect(editorPath('PERSON', ['basic'], {})).toMatchObject({
      part: 'basic',
      selection: [],
      panel: null,
    })
  })

  it('reads the panel from the query and leaves the part path alone', () => {
    expect(editorPath('GAME', ['cast'], { panel: 'protect' })).toMatchObject({
      part: 'cast',
      selection: [],
      panel: 'protect',
      segments: ['cast'],
    })
    expect(editorPath('GAME', ['releases', '61022'], { panel: 'preview' })).toMatchObject({
      part: 'releases',
      selection: [61022],
      panel: 'preview',
      segments: ['releases', '61022'],
    })
    expect(editorPath('GAME', ['releases', 'preview'], {})).toMatchObject({
      part: 'releases',
      selection: [],
      panel: null,
    })
    expect(editorPath('GAME', [], { panel: 'unknown' })).toMatchObject({ panel: null })
  })

  it('reads the edit being undone', () => {
    expect(editorPath('GAME', ['cast'], { panel: 'undo', edit: '535' })).toMatchObject({
      part: 'cast',
      panel: 'undo',
      edit: 535,
      segments: ['cast'],
    })
    expect(editorPath('GAME', [], { panel: 'undo', edit: 'x' })).toMatchObject({
      panel: 'undo',
      edit: null,
    })
  })

  it('reads what the side column is choosing and writes it back the same way', () => {
    const picks: EditorPick[] = [
      { kind: 'cast' },
      { kind: 'character', appearance: 912510 },
      { kind: 'character', appearance: -3 },
      { kind: 'person', value: 9795698 },
      { kind: 'person', value: -12 },
    ]
    for (const pick of picks) expect(pickOf({ pick: pickQuery(pick) })).toEqual(pick)
    expect(sideOf({ side: '-1~964342' })).toEqual([-1, 964342])
    expect(sideQuery([-1, 964342])).toBe('-1~964342')
    expect(sideQuery([])).toBeNull()
    expect(pickOf({ pick: 'person.x' })).toBeNull()
    expect(pickOf({ pick: 'work.3' })).toBeNull()
    expect(pickOf({})).toBeNull()
    expect(pickQuery(null)).toBeNull()
  })
})
