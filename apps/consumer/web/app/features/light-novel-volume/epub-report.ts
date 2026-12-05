import type { components } from '@hikarinagi/api-contract/v3'
import type { MessageKey } from '~~/i18n/keys'

export type EpubReportBody = components['schemas']['EpubReportDto']
export type EpubReportReason = EpubReportBody['reason']

type ReportableReason = Exclude<EpubReportReason, 'MISSING'>

const EPUB_REPORT_REASON_LABELS = {
  WRONG_VOLUME: 'lightNovelVolume.epubReport.reason.WRONG_VOLUME',
  BUNDLE: 'lightNovelVolume.epubReport.reason.BUNDLE',
  JAPANESE_ORIGINAL: 'lightNovelVolume.epubReport.reason.JAPANESE_ORIGINAL',
  MACHINE_TRANSLATION: 'lightNovelVolume.epubReport.reason.MACHINE_TRANSLATION',
  CORRUPT: 'lightNovelVolume.epubReport.reason.CORRUPT',
  OTHER: 'lightNovelVolume.epubReport.reason.OTHER',
} satisfies Record<ReportableReason, MessageKey>

export const EPUB_REPORT_REASON_VALUES = Object.keys(EPUB_REPORT_REASON_LABELS) as [
  ReportableReason,
  ...ReportableReason[],
]

export const EPUB_REPORT_REASON_OPTIONS = EPUB_REPORT_REASON_VALUES.map(value => ({
  label: EPUB_REPORT_REASON_LABELS[value],
  value,
}))

export function toEpubReportBody(values: {
  reason: EpubReportReason
  description?: string | null
}): EpubReportBody {
  const description = values.description?.trim() ?? ''
  return {
    reason: values.reason,
    ...(description ? { description } : {}),
  }
}
