import { linkCode } from '@hikarinagi/shared'
import { codeLabel } from '~/features/wiki/values'
import { translate } from '~/utils/i18n'
import type {
  EditableEntry,
  EditorDraft,
  EntryDefinition,
  EntryStatement,
  PropertyDefinition,
  Statements,
  ValueDraft,
} from './draft'
import { propertyOf } from './working'

type EntryType = EditableEntry['type']
type Property = EntryStatement['property']

export interface Problem {
  entry: number
  property: Property | null
  id: number | null
  message: string
}

export interface ValueCheck {
  field: 'code' | 'text'
  message: string
  elsewhere: { type: EntryType; property: Property; code: string; text: string } | null
}

export function kindLabel(definition: Pick<PropertyDefinition, 'shape' | 'property'>): string {
  if (definition.shape === 'credit') return translate('wiki.credit.role')
  if (definition.property === 'INCLUDED_GAME' || definition.property === 'INCLUDED_VOLUME')
    return translate('wiki.entry.versionKind')
  if (definition.property === 'GAME_RELATION' || definition.property === 'SERIES_RELATION')
    return translate('wiki.relation.kind')
  return translate('wiki.identifier.kind')
}

const coded = (definition: PropertyDefinition) =>
  Boolean(definition.codes?.length) &&
  (definition.shape === 'identifier' ||
    definition.shape === 'credit' ||
    ((definition.shape === 'url' || definition.shape === 'entry') && !definition.optional_code))

const named = (shape: string, value: ValueDraft) =>
  shape === 'entry'
    ? Boolean(value.target)
    : Boolean(value.text?.trim() || (shape === 'credit' && value.target))

export function valueCheck(
  definition: PropertyDefinition,
  value: ValueDraft,
  definitions: Map<EntryType, EntryDefinition>,
): ValueCheck | null {
  const text = value.text?.trim() ?? ''
  if (definition.shape === 'identifier' && /^https?:\/\//i.test(text)) {
    const link = linkCode(text)
    const place =
      link && !definition.codes?.includes(link.code)
        ? [...definitions.values()]
            .flatMap(entry => entry.properties.map(item => ({ entry, item })))
            .find(({ item }) => item.shape === 'identifier' && item.codes?.includes(link.code))
        : undefined
    if (!link || !place)
      return { field: 'text', message: translate('wiki.problem.url'), elsewhere: null }
    return {
      field: 'text',
      message: translate('wiki.problem.elsewhere', {
        site: codeLabel(place.item.property, link.code),
        entry: place.entry.label,
        property: place.item.label,
      }),
      elsewhere: link.text
        ? {
            type: place.entry.type,
            property: place.item.property,
            code: link.code,
            text: link.text,
          }
        : null,
    }
  }
  if (!coded(definition) || value.code !== null || !named(definition.shape, value)) return null
  return {
    field: 'code',
    message: translate('wiki.problem.code', { kind: kindLabel(definition) }),
    elsewhere: null,
  }
}

const valid = (date: string | null, precision: string | null) => !date || Boolean(precision)

function valueProblems(shape: string, value: ValueDraft): string[] {
  const found: string[] = []
  if (shape === 'date' && !valid(value.date, value.date_precision))
    found.push(translate('wiki.problem.date'))
  if (
    !valid(value.period_from, value.period_from_precision) ||
    !valid(value.period_to, value.period_to_precision)
  )
    found.push(translate('wiki.problem.period'))
  else if (value.period_from && value.period_to && value.period_from > value.period_to)
    found.push(translate('wiki.problem.periodOrder'))
  return found
}

function filled(shape: string, value: ValueDraft): boolean {
  if (shape === 'entry') return Boolean(value.target)
  if (shape === 'image') return Boolean(value.media)
  if (shape === 'date') return Boolean(value.date)
  if (shape === 'money') return Boolean(value.amount)
  if (shape === 'integer') return value.number !== null
  if (shape === 'code' || shape === 'language') return Boolean(value.code)
  if (shape === 'credit') return Boolean(value.text?.trim() || value.target)
  return Boolean(value.text?.trim())
}

export function problemsOf(
  draft: EditorDraft,
  entries: {
    id: number
    type: EntryType
    entry: Pick<EditableEntry, 'id' | 'statements'> | null
  }[],
  definitions: Map<EntryType, EntryDefinition>,
  statements: Statements,
): Problem[] {
  const problems: Problem[] = []
  for (const { id, type, entry } of entries) {
    if (id in draft.deleted) continue
    for (const definition of definitions.get(type)?.properties ?? []) {
      const view = propertyOf(entry, id, definition.property, draft, statements)
      const add = (message: string, item: number) =>
        problems.push({ entry: id, property: definition.property, id: item, message })
      for (const item of view.values) {
        if (item.state === 'removed') {
          if (!item.reason) add(translate('wiki.problem.reason'), item.id)
          continue
        }
        if (item.state === 'same' || item.state === 'moved_out') continue
        if (item.state === 'added' && !filled(definition.shape, item.value))
          add(translate('wiki.problem.blank'), item.id)
        const check = valueCheck(definition, item.value, definitions)
        if (check) add(check.message, item.id)
        for (const message of valueProblems(definition.shape, item.value)) add(message, item.id)
      }
    }
  }
  return problems
}
