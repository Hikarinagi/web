import type { ApiData, ApiRequestBody } from '@hikarinagi/api-contract/v3'
import type { MessageKey } from '~~/i18n/keys'

export type MangaRate = ApiData<'/api/v3/mangas/{id}/rate', 'get'>
export type MangaRateStats = ApiData<'/api/v3/mangas/{id}/rates/statistics', 'get'>
export type UpsertMangaRateBody = ApiRequestBody<'/api/v3/mangas/{id}/rate', 'put'>
export type MangaRateStatus = Exclude<MangaRate['status'], null>
export type MangaRateList = ApiData<'/api/v3/mangas/{id}/rates', 'get'>
export type MangaRateListItem = MangaRateList['items'][number]

export { RATE_HIGHLY_RATED_LIKES } from '~/features/galgame/rate'

export const MANGA_STATUS_ORDER: readonly MangaRateStatus[] = [
  'PLAN',
  'GOING',
  'COMPLETED',
  'ON_HOLD',
  'DROPPED',
]

export const MANGA_STATUS_SUB: Record<MangaRateStatus, MessageKey> = {
  PLAN: 'manga.rate.sub.PLAN',
  GOING: 'manga.rate.sub.GOING',
  COMPLETED: 'manga.rate.sub.COMPLETED',
  ON_HOLD: 'manga.rate.sub.ON_HOLD',
  DROPPED: 'manga.rate.sub.DROPPED',
}
