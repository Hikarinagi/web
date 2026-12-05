import type { EpubReviewStatus } from '~/features/light-novel-volume/epub-correction'
import type { IntakeItem } from './useNovelIntake'

export interface IntakeStatus {
  ink: 'red' | 'blue' | 'ink'
  label: string
  busy?: boolean
  hint?: string
}

export const REVIEW_TAG_TONE: Record<
  EpubReviewStatus,
  'neutral' | 'success' | 'info' | 'warning' | 'danger'
> = {
  PENDING: 'neutral',
  RUNNING: 'neutral',
  PASSED: 'success',
  NEEDS_HUMAN: 'info',
  REJECTED: 'warning',
  FAILED: 'danger',
}

export function reviewStatus(status: EpubReviewStatus): IntakeStatus {
  switch (status) {
    case 'PASSED':
      return { ink: 'red', label: translate('contribute.listed') }
    case 'NEEDS_HUMAN':
      return {
        ink: 'blue',
        label: translate('contribute.status.needsHuman'),
        hint: translate('contribute.status.needsHumanHint'),
      }
    case 'REJECTED':
      return { ink: 'ink', label: translate('contribute.status.rejected') }
    case 'FAILED':
      return {
        ink: 'ink',
        label: translate('contribute.status.failed'),
        hint: translate('contribute.status.failedHint'),
      }
    default:
      return { ink: 'ink', label: translate('contribute.status.checking'), busy: true }
  }
}

export function intakeStatus(item: IntakeItem, duplicate: boolean): IntakeStatus {
  if (item.stage === 'reading')
    return { ink: 'ink', label: translate('contribute.status.reading'), busy: true }
  if (item.stage === 'identifying')
    return { ink: 'ink', label: translate('contribute.status.identifying'), busy: true }
  if (item.stage === 'uploading')
    return { ink: 'ink', label: translate('common.uploading'), busy: true }
  if (item.stage === 'failed')
    return { ink: 'ink', label: translate('contribute.status.uploadFailed') }
  if (item.review) return reviewStatus(item.review.status)
  if (duplicate) {
    return {
      ink: 'ink',
      label: translate('contribute.status.duplicate'),
      hint: translate('contribute.status.duplicateHint'),
    }
  }
  switch (item.verdict) {
    case 'missing':
      return { ink: 'red', label: translate('contribute.status.missing') }
    case 'present':
      return {
        ink: 'ink',
        label: translate('contribute.listed'),
        hint: translate('contribute.status.presentHint'),
      }
    case 'bundle':
      return {
        ink: 'ink',
        label: translate('contribute.status.bundle'),
        hint: translate('contribute.status.bundleHint'),
      }
    case 'unreadable':
      return {
        ink: 'ink',
        label: translate('contribute.status.unreadable'),
        hint: translate('contribute.status.unreadableHint'),
      }
    case 'oversize':
      return {
        ink: 'ink',
        label: translate('contribute.status.oversize'),
        hint: translate('contribute.status.oversizeHint'),
      }
    default:
      return { ink: 'blue', label: translate('contribute.status.unknown') }
  }
}
