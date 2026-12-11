import { getCookie, type H3Event } from 'h3'
import { VISITOR_COOKIE, VISITOR_PATTERN } from '#shared/utils/visitor'
import { loadPlacements, promoPreview } from '../../features/promotion/placements'
import { fetchBackendData } from '../../utils/backend-api'
import { definePageBffHandler } from '../../utils/page-bff'

async function handler(event: H3Event) {
  const visitor = getCookie(event, VISITOR_COOKIE)
  const preview = promoPreview(event)
  const [landing, placements] = await Promise.all([
    fetchBackendData(event, '/api/v3/landing/galgames', {
      query: {
        ...(visitor && VISITOR_PATTERN.test(visitor) ? { visitor } : {}),
        ...(preview ? { preview } : {}),
      },
    }),
    loadPlacements(event, ['GALGAME_LANDING_FEED']),
  ])
  return { ...landing, banners: placements.GALGAME_LANDING_FEED }
}

export type GalgamesPageData = Awaited<ReturnType<typeof handler>>
export default definePageBffHandler(handler)
