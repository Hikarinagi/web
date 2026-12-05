import { translate, tryTranslate } from '~/utils/i18n'
import type { EditPreview, EntryStatement } from './draft'
import { draftIdOf, type Trace } from './operations'

type Property = EntryStatement['property']

export interface Issue {
  reason: string
  entry: number | null
  property: Property | null
  value: number | null
  field: string | null
  evidence: string | null
}

export type Checked = Pick<EditPreview, 'violations' | 'entries' | 'locked'>

const EVIDENCE = /^operations\.\d+\.evidence(?:\.\d+\.(url|excerpt))?/
const FIELD = /^operations\.\d+\.(value(?:\.\w+)?)/

export function issuesOf(preview: Checked, trace: Trace[]): Issue[] {
  const created = new Map(
    preview.entries.flatMap(entry => {
      const id = draftIdOf(entry.ref)
      return id === null ? [] : [[entry.entry_id, id] as const]
    }),
  )
  const entryOf = (id: number | undefined) =>
    id === undefined ? null : id < 0 ? (created.get(id) ?? null) : id
  return [
    ...preview.violations
      .filter(violation => violation.reason !== 'conflict')
      .map(violation => {
        const at = violation.operation === undefined ? undefined : trace[violation.operation]
        const field = violation.field?.match(EVIDENCE)
        const own = violation.statement_id !== undefined && violation.statement_id > 0
        return {
          reason: violation.reason,
          entry: entryOf(violation.entry_id) ?? at?.entry ?? null,
          property: violation.property ?? at?.property ?? null,
          value: at?.value ?? (own ? violation.statement_id! : null),
          field: violation.field?.match(FIELD)?.[1] ?? null,
          evidence: field && at?.evidence ? `${at.evidence}.${field[1] ?? 'url'}` : null,
        }
      }),
    ...preview.locked.map(entry => ({
      reason: 'locked',
      entry,
      property: null,
      value: null,
      field: null,
      evidence: null,
    })),
  ]
}

export const uncovered = (checked: Set<number>) => (issue: Issue) =>
  !(issue.value !== null && checked.has(issue.value) && issue.field?.startsWith('value'))

export function refusalText(reason: string): string {
  return tryTranslate(`validation.wikiWrite.${reason}`) ?? translate('wiki.check.unknown')
}

export function evidenceErrors(issues: Issue[]): Record<string, string> {
  return Object.fromEntries(
    issues.flatMap(issue => (issue.evidence ? [[issue.evidence, refusalText(issue.reason)]] : [])),
  )
}
