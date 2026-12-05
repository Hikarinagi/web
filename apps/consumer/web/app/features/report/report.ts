import type { components } from '@hikarinagi/api-contract/v3'
import type { MessageKey } from '~~/i18n/keys'

export type ReportBody = components['schemas']['ReportDto']
export type ReportReason = ReportBody['reason']

export const REPORT_REASON_KEYS = {
  SPAM: 'report.reason.SPAM',
  INAPPROPRIATE: 'report.reason.INAPPROPRIATE',
  HARASSMENT: 'report.reason.HARASSMENT',
  VIOLENCE: 'report.reason.VIOLENCE',
  SCAM: 'report.reason.SCAM',
  DISCRIMINATION: 'report.reason.DISCRIMINATION',
  OTHER: 'report.reason.OTHER',
} satisfies Record<ReportReason, MessageKey>

export const REPORT_REASON_VALUES = Object.keys(REPORT_REASON_KEYS) as [
  ReportReason,
  ...ReportReason[],
]

export function toReportBody(values: {
  reason: ReportReason
  description?: string | null
}): ReportBody {
  const description = values.description?.trim() ?? ''
  return {
    reason: values.reason,
    ...(description ? { description } : {}),
  }
}
