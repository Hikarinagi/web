import type { EditableEntry, EditorDraft, EntryStatement } from './draft'
import type { ReviewGroup } from './review'

type EntryType = EditableEntry['type']
type Property = EntryStatement['property']

export type PartKey =
  | 'basic'
  | 'releases'
  | 'cast'
  | 'credits'
  | 'relations'
  | 'images'
  | 'volumes'
  | 'sets'
  | 'history'
  | 'refs'

export interface EditorPart {
  key: PartKey
  label:
    | 'basic'
    | 'releases'
    | 'cast'
    | 'credits'
    | 'seriesCredits'
    | 'relations'
    | 'images'
    | 'volumes'
    | 'sets'
    | 'history'
    | 'refs'
}

const TRAIL: readonly EditorPart[] = [
  { key: 'history', label: 'history' },
  { key: 'refs', label: 'refs' },
]

export const GAME_PARTS: readonly EditorPart[] = [
  { key: 'basic', label: 'basic' },
  { key: 'releases', label: 'releases' },
  { key: 'cast', label: 'cast' },
  { key: 'credits', label: 'credits' },
  { key: 'relations', label: 'relations' },
  { key: 'images', label: 'images' },
  ...TRAIL,
]

export const SERIES_PARTS: readonly EditorPart[] = [
  { key: 'basic', label: 'basic' },
  { key: 'volumes', label: 'volumes' },
  { key: 'sets', label: 'sets' },
  { key: 'credits', label: 'seriesCredits' },
  { key: 'cast', label: 'cast' },
  { key: 'relations', label: 'relations' },
  ...TRAIL,
]

export const ENTRY_PARTS: readonly EditorPart[] = [{ key: 'basic', label: 'basic' }, ...TRAIL]

const RELATIONS: readonly Property[] = ['GAME_RELATION', 'SERIES_RELATION', 'ADAPTATION']

export function partOf(owner: EntryType, type: EntryType, property: Property): string {
  if (type === 'APPEARANCE') return 'cast'
  if (owner === 'GAME') {
    if (type === 'PRODUCT') return 'releases'
    if (property === 'SAMPLE_IMAGE' || property === 'TITLE_LOGO') return 'images'
    if (RELATIONS.includes(property)) return 'relations'
    if (property === 'CREDIT') return 'credits'
    return 'basic'
  }
  if (type === 'VOLUME' || type === 'BOOK') return 'volumes'
  if (type === 'VOLUME_SET') return 'sets'
  if (property === 'CREDIT') return 'credits'
  if (RELATIONS.includes(property)) return 'relations'
  return 'basic'
}

export const ELSEWHERE: Partial<Record<EntryType, readonly Property[]>> = {
  GAME: ['SAMPLE_IMAGE', 'TITLE_LOGO', 'GAME_RELATION', 'ADAPTATION', 'CREDIT'],
  SERIES: ['SERIES_RELATION', 'ADAPTATION', 'CREDIT'],
  ORGANIZATION: ['PARENT', 'MEMBER'],
}

function partFor(owner: EntryType, type: EntryType, property: Property): string {
  if (type === 'APPEARANCE' || type === 'CHARACTER' || type === 'FORM') return 'cast'
  if ((type === 'PERSON' || type === 'ORGANIZATION') && (owner === 'GAME' || owner === 'SERIES'))
    return 'credits'
  return partOf(owner, type, property)
}

export function changedParts(
  owner: EntryType,
  root: number,
  groups: ReviewGroup[],
  draft: EditorDraft,
): Record<string, number> {
  const counts: Record<string, number> = {}
  const bump = (part: string) => (counts[part] = (counts[part] ?? 0) + 1)
  let ordered = false
  for (const group of groups) {
    if (group.id !== root && (group.created || group.id in draft.deleted)) {
      bump(partFor(owner, group.type, 'NAME'))
      continue
    }
    for (const row of group.rows) {
      const counted =
        group.id !== root &&
        group.type === 'APPEARANCE' &&
        row.property === 'ORDER' &&
        (owner === 'GAME' || owner === 'SERIES')
      if (counted && ordered) continue
      if (counted) ordered = true
      bump(partFor(owner, group.type, row.property))
    }
  }
  return counts
}
