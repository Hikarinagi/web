import { getRouterParam, type H3Event } from 'h3'
import { loadPlacements } from '../../../features/promotion/placements'
import { fetchBackendData } from '../../../utils/backend-api'
import { definePageBffHandler } from '../../../utils/page-bff'

export async function handler(event: H3Event) {
  const id = Number(getRouterParam(event, 'id'))

  const [
    galgame,
    display,
    facts,
    products,
    credits,
    tags,
    characters,
    relations,
    contributors,
    rate_stats,
    top_rates,
    articles,
    my_rate,
    favorite,
    my_cover_vote,
    dlsite,
    collectors,
    placements,
  ] = await Promise.all([
    fetchBackendData(event, '/api/v3/galgames/{id}', { path: { id } }),
    fetchBackendData(event, '/api/v3/galgames/{id}/display', { path: { id } }),
    fetchBackendData(event, '/api/v3/galgames/{id}/facts', { path: { id } }),
    fetchBackendData(event, '/api/v3/galgames/{id}/products', { path: { id } }),
    fetchBackendData(event, '/api/v3/galgames/{id}/credits', { path: { id } }),
    fetchBackendData(event, '/api/v3/galgames/{id}/tags', { path: { id } }),
    fetchBackendData(event, '/api/v3/galgames/{id}/characters', { path: { id } }),
    fetchBackendData(event, '/api/v3/galgames/{id}/relations', { path: { id } }),
    fetchBackendData(event, '/api/v3/galgames/{id}/contributors', { path: { id } }),
    fetchBackendData(event, '/api/v3/galgames/{id}/rates/statistics', { path: { id } }),
    fetchBackendData(event, '/api/v3/galgames/{id}/rates', {
      path: { id },
      query: { page: 1, page_size: 12, sort: 'hot', has_content: true },
    }),
    fetchBackendData(event, '/api/v3/galgames/{id}/articles', {
      path: { id },
      query: { page: 1, page_size: 6 },
    }),
    fetchBackendData(event, '/api/v3/galgames/{id}/rate', { path: { id } }).catch(() => null),
    fetchBackendData(event, '/api/v3/user/me/favorite/galgames/{galgame_id}', {
      path: { galgame_id: id },
    }).catch(() => null),
    fetchBackendData(event, '/api/v3/galgames/{id}/covers/vote', { path: { id } }).catch(
      () => null,
    ),
    fetchBackendData(event, '/api/v3/galgames/{id}/dlsite', { path: { id } }).catch(() => null),
    fetchBackendData(event, '/api/v3/galgames/{id}/collectors', { path: { id } }).catch(() => null),
    loadPlacements(event, ['GALGAME_DETAIL_RAIL']),
  ])

  const brand = display.brands.find(item => item.producer_id)
  const brandId = brand?.producer_id
  const [brandWorks, brandFollow] = brandId
    ? await Promise.all([
        fetchBackendData(event, '/api/v3/producers/{id}/galgames', {
          path: { id: brandId },
          query: { page: 1, page_size: 100, sort: 'publication' },
        }).catch(() => null),
        fetchBackendData(event, '/api/v3/producers/{id}/follow', { path: { id: brandId } }).catch(
          () => null,
        ),
      ])
    : [null, null]

  return {
    galgame,
    display,
    facts,
    products,
    credits,
    tags,
    characters,
    relations,
    contributors,
    rate_stats,
    top_rates,
    articles,
    my_rate,
    favorite,
    my_cover_vote,
    dlsite,
    collectors,
    rail: placements.GALGAME_DETAIL_RAIL,
    brand_works:
      brandId && brandWorks
        ? {
            id: brandId,
            name: brand.text,
            following: brandFollow?.following ?? false,
            list: brandWorks,
          }
        : null,
  }
}

export type GalgamePageData = Awaited<ReturnType<typeof handler>>
export default definePageBffHandler(handler, {
  mergedRedirect: id => `/galgames/${id}`,
})
