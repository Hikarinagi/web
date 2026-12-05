import type { ApiData } from '@hikarinagi/api-contract/v3'
import type { MessageKey } from '~~/i18n/keys'

export type PointRecord = ApiData<'/api/v3/user/me/hikari-points/records', 'get'>['items'][number]

export const POINT_REASON_LABELS: Record<PointRecord['reason'], MessageKey> = {
  CHECK_IN_ADD: 'hikariPoints.reason.CHECK_IN_ADD',
  CHECK_IN_MILESTONE_ADD: 'hikariPoints.reason.CHECK_IN_MILESTONE_ADD',
  CHECK_IN_MAKE_UP_SUBTRACT: 'hikariPoints.reason.CHECK_IN_MAKE_UP_SUBTRACT',
  DECORATION_PURCHASE_SUBTRACT: 'hikariPoints.reason.DECORATION_PURCHASE_SUBTRACT',
  MAKE_UP_CARD_PURCHASE_SUBTRACT: 'hikariPoints.reason.MAKE_UP_CARD_PURCHASE_SUBTRACT',
  DOWNLOAD_CARD_PURCHASE_SUBTRACT: 'hikariPoints.reason.DOWNLOAD_CARD_PURCHASE_SUBTRACT',
  AI_QUOTA_PURCHASE_SUBTRACT: 'hikariPoints.reason.AI_QUOTA_PURCHASE_SUBTRACT',
  SYSTEM_ADD: 'hikariPoints.reason.SYSTEM_ADD',
  SYSTEM_SUBTRACT: 'hikariPoints.reason.SYSTEM_SUBTRACT',
  RATE_ADD: 'hikariPoints.reason.RATE_ADD',
  REVIEW_ADD: 'hikariPoints.reason.REVIEW_ADD',
  CONTRIBUTION_ADD: 'hikariPoints.reason.CONTRIBUTION_ADD',
  READING_ADD: 'hikariPoints.reason.READING_ADD',
  POST_ADD: 'hikariPoints.reason.POST_ADD',
  ARTICLE_ADD: 'hikariPoints.reason.ARTICLE_ADD',
  COMMENT_ADD: 'hikariPoints.reason.COMMENT_ADD',
  TRANSLATION_ADD: 'hikariPoints.reason.TRANSLATION_ADD',
  EPUB_ADD: 'hikariPoints.reason.EPUB_ADD',
  FIRST_TIME_ADD: 'hikariPoints.reason.FIRST_TIME_ADD',
  LOTTERY_ADD: 'lottery.pointsReason',
}

export function reasonLabel(reason: string): string {
  const key = POINT_REASON_LABELS[reason as PointRecord['reason']]
  return key ? translate(key) : reason
}
