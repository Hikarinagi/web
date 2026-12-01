import { translate } from '~/utils/i18n'
import type {
  EditableEntry,
  EditorDraft,
  EntryDefinition,
  EntryStatement,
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

const valid = (date: string | null, precision: string | null) => !date || Boolean(precision)

function valueProblems(shape: string, value: ValueDraft): string[] {
  const found: string[] = []
  if (value.value_kind === 'UNKNOWN') return found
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
  if (value.value_kind === 'UNKNOWN') return true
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
        for (const message of valueProblems(definition.shape, item.value)) add(message, item.id)
      }
    }
  }
  return problems
}
