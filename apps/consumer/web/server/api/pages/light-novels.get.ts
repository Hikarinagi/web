import { getCookie, type H3Event } from 'h3'
import { VISITOR_COOKIE, VISITOR_PATTERN } from '#shared/utils/visitor'
import { RANKING_LEAD } from '~/features/ranking/ranking'
import { loadPlacements } from '../../features/promotion/placements'
import { fetchBackendData } from '../../utils/backend-api'
import { definePageBffHandler } from '../../utils/page-bff'

async function handler(event: H3Event) {
  const visitor = getCookie(event, VISITOR_COOKIE)
  const [landing, ranking, shelf, placements] = await Promise.all([
    fetchBackendData(event, '/api/v3/landing/light-novels', {
      query: visitor && VISITOR_PATTERN.test(visitor) ? { visitor } : {},
    }),
    fetchBackendData(event, '/api/v3/landing/light-novels/ranking', {
      query: { period: 'week', limit: RANKING_LEAD },
    }).catch(() => null),
    fetchBackendData(event, '/api/v3/reader/me/reading', {
      query: { page: 1, page_size: 12, status: 'reading' },
    }).catch(() => null),
    loadPlacements(event, ['LIGHT_NOVEL_LANDING_FEED']),
  ])
  const fresh = new Set(landing.fresh.map(item => item.id))
  return {
    ...landing,
    ranking: ranking?.items ?? [],
    reading: (shelf?.items ?? []).filter(item => !fresh.has(item.light_novel_id)),
    banners: placements.LIGHT_NOVEL_LANDING_FEED,
  }
}

export type LightNovelsPageData = Awaited<ReturnType<typeof handler>>
export default definePageBffHandler(handler)
