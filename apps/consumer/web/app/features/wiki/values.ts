import {
  ageRatingLabel,
  channelLabel,
  creditRoleLabel,
  releaseStatusLabel,
  versionKindLabel,
} from '~/features/entry/labels'
import { RELATION_LABELS, langLabel } from '~/features/galgame/labels'
import { platformLabel } from '~/features/galgame/platforms'
import type { components } from '@hikarinagi/api-contract/v3'
import { CODE_LABELS, identifierLabel } from './codes'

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
  if (property === 'PLATFORM') return platformLabel(code)
  if (property === 'LANGUAGE') return langLabel(code)
  if (property === 'RELEASE_STATUS') return releaseStatusLabel(code) ?? code
  if (property === 'AGE_RATING') return ageRatingLabel(code) ?? code
  if (property === 'CHANNEL_CODE') return channelLabel(code)
  if (property === 'CREDIT') return creditRoleLabel(code)
  if (property === 'INCLUDED_GAME') return versionKindLabel(code) ?? code
  if (property === 'GAME_RELATION') return RELATION_LABELS[code] ?? code
  if (property === 'IDENTIFIER') return identifierLabel(code)
  return CODE_LABELS[property]?.[code] ?? code
}

export function relationLead(code: string | null, side: 'held' | 'given'): string {
  if (code === 'SAME_SERIES') return '它与本作'
  return side === 'given' ? '它是本作的' : '本作是它的'
}

export function relationPhrase(
  property: WikiProperty,
  code: string,
  side: 'other' | 'self',
): string {
  const label = codeLabel(property, code)
  if (code === 'SAME_SERIES') return side === 'other' ? '它与本作同系列' : '本作与它同系列'
  return side === 'other' ? `它是本作的${label}` : `本作是它的${label}`
}

export function sourceText(statement: Pick<ComparedStatement, 'citations'>): string {
  const names = statement.citations
    .filter(
      citation =>
        citation.role === 'SUPPORT' && citation.method !== 'IMPORT' && citation.method !== 'MEMBER',
    )
    .map(
      citation =>
        citation.source ?? citation.url ?? (citation.method === 'SCREENSHOT' ? '作品截图' : ''),
    )
  return [...new Set(names.filter(Boolean))].join('、')
}
