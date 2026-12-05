import type { ApiData } from '@hikarinagi/api-contract/v3'
import type { MessageKey } from '~~/i18n/keys'

export type RankingPeriod = 'day' | 'week' | 'month'
export type RankingMedium = 'mangas' | 'light-novels'
export type BackendMangaRankingItem = ApiData<
  '/api/v3/landing/mangas/ranking',
  'get'
>['items'][number]
export type BackendNovelRankingItem = ApiData<
  '/api/v3/landing/light-novels/ranking',
  'get'
>['items'][number]

export const RANKING_PERIODS: { value: RankingPeriod; label: MessageKey }[] = [
  { value: 'day', label: 'ranking.period.day' },
  { value: 'week', label: 'ranking.period.week' },
  { value: 'month', label: 'ranking.period.month' },
]

export const RANKING_MEDIUMS: { value: RankingMedium; label: MessageKey }[] = [
  { value: 'mangas', label: 'common.kind.manga' },
  { value: 'light-novels', label: 'common.kind.lightNovel' },
]

export const RANKING_LEAD = 5

export function readRankingQuery(query: Record<string, unknown>): RankingPeriod {
  const raw = Array.isArray(query.period) ? query.period[0] : query.period
  return raw === 'day' || raw === 'month' ? raw : 'week'
}

function search(period: RankingPeriod) {
  return period === 'week' ? '' : `?period=${period}`
}

export function rankingBff(medium: RankingMedium, period: RankingPeriod): `/api/pages/${string}` {
  return `/api/pages/${medium}/ranking${search(period)}`
}

export function rankingRoute(medium: RankingMedium, period: RankingPeriod) {
  return `/${medium}/ranking${search(period)}`
}
