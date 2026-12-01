import type { ApiData, components } from '@hikarinagi/api-contract/v3'

export type EditableEntry = ApiData<'/api/v3/wiki/entries/{id}', 'get'>
export type EntryStatement = EditableEntry['statements'][number]
export type EditOperation = components['schemas']['SaveEditDto']['operations'][number]
export type CitationInput = components['schemas']['CitationInputDto']
export type DeprecationReason = components['schemas']['WithdrawOperationDto']['reason']
export type EditPreview = components['schemas']['EditPreviewDto']
export type PropertyDefinition = components['schemas']['PropertyDefinitionDto']
export type EntryDefinition = components['schemas']['EntryDefinitionDto']
type EntryType = EditableEntry['type']
type Property = EntryStatement['property']

export const VALUE_FIELDS = [
  'value_kind',
  'text',
  'reading',
  'original',
  'code',
  'role',
  'song',
  'song_kind',
  'date',
  'date_precision',
  'amount',
  'currency',
  'tax_included',
  'number',
  'archive_url',
] as const

export const QUALIFIER_FIELDS = [
  'period_from',
  'period_from_precision',
  'period_to',
  'period_to_precision',
  'part',
  'language',
] as const

export type ValueDraft = Pick<
  EntryStatement,
  | (typeof VALUE_FIELDS)[number]
  | (typeof QUALIFIER_FIELDS)[number]
  | 'target'
  | 'media'
  | 'versions'
  | 'spoiler'
>

export interface AddedValue {
  id: number
  entry: number
  property: Property
  value: ValueDraft
}

export interface EditorDraft {
  base: Record<number, number>
  created: { id: number; type: EntryType }[]
  added: AddedValue[]
  changed: Record<number, ValueDraft>
  removed: Record<number, DeprecationReason | null>
  contradicting: Record<number, { url: string; excerpt: string }>
  restored: number[]
  moved: Record<number, number>
  positions: Record<number, number>
  rated: Record<number, { sexual: number; violence: number }>
  deleted: Record<number, { url: string; excerpt: string }>
  borrowed?: number[]
  note: string
  basis: { url: string; media: NonNullable<ValueDraft['media']>[] }
}

export type Statements = Map<number, { entry: number; statement: EntryStatement }>

export function emptyDraft(): EditorDraft {
  return {
    base: {},
    created: [],
    added: [],
    changed: {},
    removed: {},
    contradicting: {},
    restored: [],
    moved: {},
    positions: {},
    rated: {},
    deleted: {},
    note: '',
    basis: { url: '', media: [] },
  }
}

export function emptyValue(): ValueDraft {
  return {
    value_kind: 'VALUE',
    text: null,
    reading: null,
    original: null,
    code: null,
    role: null,
    song: null,
    song_kind: null,
    date: null,
    date_precision: null,
    amount: null,
    currency: null,
    tax_included: null,
    number: null,
    archive_url: null,
    period_from: null,
    period_from_precision: null,
    period_to: null,
    period_to_precision: null,
    part: null,
    language: null,
    target: null,
    media: null,
    versions: [],
    spoiler: 'NONE',
  }
}

export function entryState(
  draft: EditorDraft,
  owner: (statement: number) => number | undefined,
  id: number,
): 'created' | 'changed' | 'deleted' | null {
  if (draft.created.some(entry => entry.id === id)) return 'created'
  if (id in draft.deleted) return 'deleted'
  const touched = [draft.changed, draft.removed, draft.moved, draft.positions]
    .flatMap(record => Object.keys(record).map(Number))
    .concat(draft.restored)
  return draft.added.some(item => item.entry === id) ||
    touched.some(statement => owner(statement) === id)
    ? 'changed'
    : null
}

export function isBlank(value: ValueDraft): boolean {
  return (
    value.value_kind === 'VALUE' &&
    [value.text, value.code, value.date, value.amount, value.number].every(blank) &&
    !value.target &&
    !value.media
  )
}

export function valueOf(statement: Omit<EntryStatement, 'editor'>): ValueDraft {
  const value = emptyValue()
  for (const field of [...VALUE_FIELDS, ...QUALIFIER_FIELDS])
    Object.assign(value, { [field]: statement[field] })
  return {
    ...value,
    target: statement.target,
    media: statement.media,
    versions: statement.versions,
    spoiler: statement.spoiler,
  }
}

export const trimmed = (value: unknown) => (typeof value === 'string' ? value.trim() : value)
export const blank = (value: unknown) =>
  value === null || value === undefined || trimmed(value) === ''

export function same(a: unknown, b: unknown): boolean {
  return (blank(a) && blank(b)) || trimmed(a) === trimmed(b)
}

export function sameValue(before: ValueDraft, after: ValueDraft): boolean {
  return (
    [...VALUE_FIELDS, ...QUALIFIER_FIELDS].every(field => same(before[field], after[field])) &&
    (before.target?.id ?? null) === (after.target?.id ?? null) &&
    (before.media?.id ?? null) === (after.media?.id ?? null) &&
    before.versions.map(item => item.id).join(',') ===
      after.versions.map(item => item.id).join(',') &&
    before.spoiler === after.spoiler
  )
}

const omit = <T>(record: Record<number, T>, id: number): Record<number, T> =>
  Object.fromEntries(Object.entries(record).filter(([key]) => Number(key) !== id))

export function setValue(
  draft: EditorDraft,
  statement: EntryStatement | undefined,
  id: number,
  value: ValueDraft,
) {
  const added = draft.added.find(item => item.id === id)
  if (added) added.value = value
  else if (statement && sameValue(valueOf(statement), value))
    draft.changed = omit(draft.changed, id)
  else draft.changed[id] = value
}

export function dropCreated(draft: EditorDraft, id: number) {
  const owned = draft.added
    .filter(item => item.entry === id)
    .flatMap(item => (item.value.target && item.value.target.id < 0 ? [item.value.target.id] : []))
    .filter(target =>
      draft.created.some(entry => entry.id === target && entry.type === 'CHARACTER'),
    )
  const gone = new Set([id, ...owned])
  const pointing = (value: ValueDraft) => Boolean(value.target && gone.has(value.target.id))
  const strip = (value: ValueDraft): ValueDraft =>
    value.versions.some(version => gone.has(version.id))
      ? { ...value, versions: value.versions.filter(version => !gone.has(version.id)) }
      : value
  draft.created = draft.created.filter(entry => !gone.has(entry.id))
  draft.added = draft.added
    .filter(item => !gone.has(item.entry) && !pointing(item.value))
    .map(item => ({ ...item, value: strip(item.value) }))
  draft.changed = Object.fromEntries(
    Object.entries(draft.changed).flatMap(([key, value]) =>
      pointing(value) ? [] : [[key, strip(value)]],
    ),
  )
  draft.moved = Object.fromEntries(
    Object.entries(draft.moved).filter(([, target]) => !gone.has(target)),
  )
}

export function changeCount(draft: EditorDraft): number {
  return (
    draft.created.filter(entry => entry.type !== 'CHARACTER').length +
    draft.added.filter(item => !draft.created.some(entry => entry.id === item.entry)).length +
    Object.keys(draft.changed).length +
    Object.keys(draft.removed).length +
    draft.restored.length +
    Object.keys(draft.moved).length +
    Object.keys(draft.positions).filter(key => !(key in draft.changed)).length +
    Object.keys(draft.rated).length +
    Object.keys(draft.deleted).length
  )
}
