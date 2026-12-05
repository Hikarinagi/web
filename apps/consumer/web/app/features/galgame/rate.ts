import type { ApiData, ApiRequestBody } from '@hikarinagi/api-contract/v3'
import type { MessageKey } from '~~/i18n/keys'

export type GalgameRate = ApiData<'/api/v3/galgames/{id}/rate', 'get'>
export type GalgameRateStats = ApiData<'/api/v3/galgames/{id}/rates/statistics', 'get'>
export type UpsertGalgameRateBody = ApiRequestBody<'/api/v3/galgames/{id}/rate', 'put'>
export type GalgameRateStatus = Exclude<GalgameRate['status'], null>
export type GalgameRateList = ApiData<'/api/v3/galgames/{id}/rates', 'get'>
export type GalgameRateListItem = GalgameRateList['items'][number]
export type GalgameRateKeyword = ApiData<
  '/api/v3/galgames/{id}/rates/keywords',
  'get'
>['keywords'][number]

export const RATE_HIGHLY_RATED_LIKES = 20

export const GALGAME_STATUS_ORDER: readonly GalgameRateStatus[] = [
  'PLAN',
  'GOING',
  'COMPLETED',
  'ON_HOLD',
  'DROPPED',
]

export const GALGAME_STATUS_SUB: Record<GalgameRateStatus, MessageKey> = {
  PLAN: 'galgame.rate.sub.PLAN',
  GOING: 'galgame.rate.sub.GOING',
  COMPLETED: 'galgame.rate.sub.COMPLETED',
  ON_HOLD: 'galgame.rate.sub.ON_HOLD',
  DROPPED: 'galgame.rate.sub.DROPPED',
}

export const GALGAME_RATE_DIMENSIONS = [
  { key: 'rate_scenario', label: 'galgame.rate.dimension.scenario' },
  { key: 'rate_direction', label: 'galgame.rate.dimension.direction' },
  { key: 'rate_music', label: 'galgame.rate.dimension.music' },
  { key: 'rate_visual', label: 'galgame.rate.dimension.visual' },
  { key: 'rate_character', label: 'galgame.rate.dimension.character' },
  { key: 'rate_system', label: 'galgame.rate.dimension.system' },
] as const satisfies ReadonlyArray<{ key: keyof UpsertGalgameRateBody; label: MessageKey }>

export type RateTierTone = 'hot' | 'good' | 'mid' | 'low'
export interface RateTier {
  label: MessageKey
  tone: RateTierTone
}

export const RATE_TIER_MIN_RATERS = 5

export function rateTier(average: number | null, ratedCount: number): RateTier | null {
  if (average == null || ratedCount < RATE_TIER_MIN_RATERS) return null
  if (average >= 9) return { label: 'galgame.rate.tier.masterpiece', tone: 'hot' }
  if (average >= 8) return { label: 'galgame.rate.tier.great', tone: 'hot' }
  if (average >= 7) return { label: 'galgame.rate.tier.good', tone: 'good' }
  if (average >= 6) return { label: 'galgame.rate.tier.fair', tone: 'mid' }
  if (average >= 5) return { label: 'galgame.rate.tier.average', tone: 'mid' }
  if (average >= 4) return { label: 'galgame.rate.tier.poor', tone: 'low' }
  return { label: 'galgame.rate.tier.awful', tone: 'low' }
}
