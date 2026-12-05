import { PROPERTY_CODE_FAMILY } from '@hikarinagi/shared'
import type { components } from '@hikarinagi/api-contract/v3'
import { codeText, translate } from '~/utils/i18n'

export type WikiProperty = components['schemas']['PropertyDefinitionDto']['property']
type DeprecationReason = components['schemas']['WithdrawOperationDto']['reason']
export type ComparedStatement = components['schemas']['ComparedStatementDto']

export const DEPRECATION_REASONS = [
  'CONTRADICTED',
  'WRONG_ENTRY',
  'DUPLICATE',
  'RESCHEDULED',
  'MALFORMED',
  'BAD_SOURCE',
  'REVERTED',
] as const

export const CHOSEN_REASONS: readonly DeprecationReason[] = [
  'CONTRADICTED',
  'WRONG_ENTRY',
  'DUPLICATE',
  'RESCHEDULED',
  'MALFORMED',
]

export const LONG_PROPERTIES: readonly WikiProperty[] = [
  'ORIGINAL_INTRO',
  'CHINESE_INTRO',
  'INTRO',
  'BONUS',
  'SPECIFICATION',
  'OFFICIAL_INTRO',
]

export function codeLabel(property: WikiProperty, code: string): string {
  const family = PROPERTY_CODE_FAMILY[property]
  return (family && codeText(family, code)) || code
}

export function relationLead(code: string | null, side: 'held' | 'given'): string {
  if (code === 'SAME_SERIES') return translate('wiki.relation.phrase.leadSame')
  return side === 'given'
    ? translate('wiki.relation.phrase.leadGiven')
    : translate('wiki.relation.phrase.leadHeld')
}

export function relationPhrase(
  property: WikiProperty,
  code: string,
  side: 'other' | 'self',
): string {
  const label = codeLabel(property, code)
  if (code === 'SAME_SERIES')
    return side === 'other'
      ? translate('wiki.relation.phrase.sameOther')
      : translate('wiki.relation.phrase.sameSelf')
  return side === 'other'
    ? translate('wiki.relation.phrase.other', { label })
    : translate('wiki.relation.phrase.self', { label })
}

export function sourceText(statement: Pick<ComparedStatement, 'citations'>): string {
  const names = statement.citations
    .filter(
      citation =>
        citation.role === 'SUPPORT' && citation.method !== 'IMPORT' && citation.method !== 'MEMBER',
    )
    .map(
      citation =>
        citation.source ??
        citation.url ??
        (citation.method === 'SCREENSHOT' ? translate('wiki.source.screenshot') : ''),
    )
  return [...new Set(names.filter(Boolean))].join(translate('common.listSeparator'))
}
