import type { components } from '@hikarinagi/api-contract/v3'
import {
  blank,
  QUALIFIER_FIELDS,
  same,
  trimmed,
  VALUE_FIELDS,
  valueOf,
  type CitationInput,
  type EditOperation,
  type EditorDraft,
  type EntryStatement,
  type Statements,
  type ValueDraft,
} from './draft'

type Property = EntryStatement['property']
type Pointer = number | { ref: string }
type ValueInput = components['schemas']['ValueInputDto']
type QualifierInput = components['schemas']['QualifierInputDto']
type QualifierPatch = components['schemas']['QualifierPatchDto']

export interface Trace {
  entry: number
  property: Property | null
  value: number | null
  evidence: string | null
}

export interface DraftOperations {
  operations: EditOperation[]
  trace: Trace[]
}

export const refOf = (id: number) => ({ ref: `n${-id}` })

export function draftIdOf(ref: string | null | undefined): number | null {
  const match = ref?.match(/^n(\d+)$/)
  return match ? -Number(match[1]) : null
}

const pointer = (id: number): Pointer => (id < 0 ? refOf(id) : id)
const clean = (value: unknown) => (blank(value) ? null : trimmed(value))

const CONTENT_FIELDS = VALUE_FIELDS.filter(field => field !== 'value_kind')

function contentOf(value: ValueDraft): ValueDraft {
  if (value.value_kind !== 'UNKNOWN') return value
  return {
    ...value,
    ...Object.fromEntries(CONTENT_FIELDS.map(field => [field, null])),
    target: null,
    media: null,
  }
}

function valueInput(draft: ValueDraft): ValueInput {
  const value = contentOf(draft)
  const fields: Record<string, unknown> = {}
  for (const field of VALUE_FIELDS) {
    const next = clean(value[field])
    if (next !== null) fields[field] = next
  }
  if (value.target) fields.target = pointer(value.target.id)
  if (value.media) fields.media_id = value.media.id
  return fields as ValueInput
}

function qualifierInput(value: ValueDraft): QualifierInput {
  const fields: Record<string, unknown> = {}
  for (const field of QUALIFIER_FIELDS) {
    const next = clean(value[field])
    if (next !== null) fields[field] = next
  }
  if (value.versions.length) fields.versions = value.versions.map(item => pointer(item.id))
  return fields as QualifierInput
}

function valuePatch(draftBefore: ValueDraft, draftAfter: ValueDraft): ValueInput {
  const before = contentOf(draftBefore)
  const after = contentOf(draftAfter)
  const patch: Record<string, unknown> = {}
  for (const field of VALUE_FIELDS)
    if (!same(before[field], after[field])) patch[field] = clean(after[field])
  if ((before.target?.id ?? null) !== (after.target?.id ?? null))
    patch.target = after.target ? pointer(after.target.id) : null
  if ((before.media?.id ?? null) !== (after.media?.id ?? null))
    patch.media_id = after.media?.id ?? null
  return patch as ValueInput
}

function qualifierPatch(before: ValueDraft, after: ValueDraft): QualifierPatch {
  const patch: Record<string, unknown> = {}
  for (const field of QUALIFIER_FIELDS)
    if (!same(before[field], after[field])) patch[field] = clean(after[field])
  const ids = (value: ValueDraft) => value.versions.map(item => item.id).join(',')
  if (ids(before) !== ids(after)) patch.versions = after.versions.map(item => pointer(item.id))
  return patch as QualifierPatch
}

function excerptOf(source: { url: string; excerpt: string } | undefined): CitationInput[] {
  if (!source || (blank(source.url) && blank(source.excerpt))) return []
  return [{ method: 'EXCERPT', url: source.url.trim(), excerpt: source.excerpt.trim() }]
}

const filled = (record: object) => Object.keys(record).length > 0

export function toOperations(draft: EditorDraft, statements: Statements): DraftOperations {
  const operations: EditOperation[] = []
  const trace: Trace[] = []
  const push = (operation: EditOperation, at: Trace) => {
    operations.push(operation)
    trace.push(at)
  }
  const ownerOf = (id: number) => statements.get(id)?.entry ?? 0
  const propertyOf = (id: number) => statements.get(id)?.statement.property ?? null

  for (const entry of draft.created)
    push(
      { op: 'create', ref: refOf(entry.id).ref, type: entry.type },
      { entry: entry.id, property: null, value: null, evidence: null },
    )
  for (const item of draft.added) {
    const qualifiers = qualifierInput(item.value)
    push(
      {
        op: 'add',
        entry: pointer(item.entry),
        property: item.property,
        value: valueInput(item.value),
        ...(filled(qualifiers) ? { qualifiers } : {}),
        ...(item.value.spoiler === 'NONE' ? {} : { spoiler: item.value.spoiler }),
      },
      { entry: item.entry, property: item.property, value: item.id, evidence: null },
    )
  }
  for (const id of draft.restored)
    push(
      { op: 'reinstate', statement: id },
      { entry: ownerOf(id), property: propertyOf(id), value: id, evidence: null },
    )
  const touched = new Set([...Object.keys(draft.changed), ...Object.keys(draft.positions)])
  for (const key of touched) {
    const statement = statements.get(Number(key))?.statement
    if (!statement || statement.id in draft.removed) continue
    const before = valueOf(statement)
    const after = draft.changed[statement.id] ?? before
    const position = draft.positions[statement.id]
    const value = valuePatch(before, after)
    const qualifiers = qualifierPatch(before, after)
    const moved = position !== undefined && position !== statement.position
    const spoiler = before.spoiler !== after.spoiler
    if (!filled(value) && !filled(qualifiers) && !moved && !spoiler) continue
    push(
      {
        op: 'change',
        statement: statement.id,
        ...(filled(value) ? { value } : {}),
        ...(filled(qualifiers) ? { qualifiers } : {}),
        ...(moved ? { position } : {}),
        ...(spoiler ? { spoiler: after.spoiler } : {}),
      },
      {
        entry: ownerOf(statement.id),
        property: statement.property,
        value: statement.id,
        evidence: null,
      },
    )
  }
  for (const [key, target] of Object.entries(draft.moved)) {
    const id = Number(key)
    push(
      { op: 'relocate', statement: id, entry: pointer(target) },
      { entry: ownerOf(id), property: propertyOf(id), value: id, evidence: null },
    )
  }
  for (const [key, reason] of Object.entries(draft.removed)) {
    const id = Number(key)
    if (!reason) continue
    const evidence =
      reason === 'CONTRADICTED' || reason === 'WRONG_ENTRY'
        ? excerptOf(draft.contradicting[id])
        : []
    push(
      { op: 'withdraw', statement: id, reason, ...(evidence.length ? { evidence } : {}) },
      { entry: ownerOf(id), property: propertyOf(id), value: id, evidence: key },
    )
  }
  for (const [key, rating] of Object.entries(draft.rated)) {
    const media = Number(key)
    const entry =
      [...statements.values()].find(item => item.statement.media?.id === media)?.entry ??
      draft.added.find(item => item.value.media?.id === media)?.entry ??
      0
    push(
      {
        op: 'rate',
        media,
        sexual: rating.sexual as 0 | 1 | 2,
        violence: rating.violence as 0 | 1 | 2,
      },
      { entry, property: null, value: null, evidence: null },
    )
  }
  for (const [key, source] of Object.entries(draft.deleted)) {
    const evidence = excerptOf(source)
    push(
      { op: 'delete', entry: Number(key), ...(evidence.length ? { evidence } : {}) },
      { entry: Number(key), property: null, value: null, evidence: `entry-${key}` },
    )
  }
  return { operations, trace }
}
