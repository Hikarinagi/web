import type { ApiData, ApiRequestBody } from '@hikarinagi/api-contract/v3'
import type { MessageKey } from '~~/i18n/keys'

export type LightNovelRate = ApiData<'/api/v3/light-novels/{id}/rate', 'get'>
export type LightNovelRateStats = ApiData<'/api/v3/light-novels/{id}/rates/statistics', 'get'>
export type UpsertLightNovelRateBody = ApiRequestBody<'/api/v3/light-novels/{id}/rate', 'put'>
export type LightNovelRateStatus = Exclude<LightNovelRate['status'], null>
export type LightNovelRateList = ApiData<'/api/v3/light-novels/{id}/rates', 'get'>
export type LightNovelRateListItem = LightNovelRateList['items'][number]
export type LightNovelRateKeyword = ApiData<
  '/api/v3/light-novels/{id}/rates/keywords',
  'get'
>['keywords'][number]

export {
  rateTier,
  RATE_HIGHLY_RATED_LIKES,
  type RateTier,
  type RateTierTone,
} from '~/features/galgame/rate'

export const LIGHT_NOVEL_STATUS_ORDER: readonly LightNovelRateStatus[] = [
  'PLAN',
  'GOING',
  'COMPLETED',
  'ON_HOLD',
  'DROPPED',
]

export const LIGHT_NOVEL_STATUS_SUB: Record<LightNovelRateStatus, MessageKey> = {
  PLAN: 'lightNovel.rate.statusSub.PLAN',
  GOING: 'lightNovel.rate.statusSub.GOING',
  COMPLETED: 'lightNovel.rate.statusSub.COMPLETED',
  ON_HOLD: 'lightNovel.rate.statusSub.ON_HOLD',
  DROPPED: 'lightNovel.rate.statusSub.DROPPED',
}

export const LIGHT_NOVEL_RATE_DIMENSIONS = [
  { key: 'rate_plot', label: 'lightNovel.rate.dimension.rate_plot' },
  { key: 'rate_character', label: 'lightNovel.rate.dimension.rate_character' },
  { key: 'rate_writing', label: 'lightNovel.rate.dimension.rate_writing' },
  { key: 'rate_worldview', label: 'lightNovel.rate.dimension.rate_worldview' },
  { key: 'rate_pacing', label: 'lightNovel.rate.dimension.rate_pacing' },
  { key: 'rate_illustration', label: 'lightNovel.rate.dimension.rate_illustration' },
] as const satisfies ReadonlyArray<{ key: keyof UpsertLightNovelRateBody; label: MessageKey }>
