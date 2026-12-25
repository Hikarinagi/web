import { getRouterParam, type H3Event } from 'h3'
import { fetchBackendData } from '../../../utils/backend-api'
import { definePageBffHandler } from '../../../utils/page-bff'

async function handler(event: H3Event) {
  const id = Number(getRouterParam(event, 'id'))

  const [
    manga,
    chapters,
    volumes,
    sets,
    people,
    producers,
    characters,
    relations,
    tags,
    rate_stats,
    top_rates,
    my_rate,
    progress,
    favorite,
    contributors,
    collectors,
  ] = await Promise.all([
    fetchBackendData(event, '/api/v3/mangas/{id}', { path: { id } }),
    fetchBackendData(event, '/api/v3/mangas/{id}/chapters', {
      path: { id },
      query: { collecting: true },
    }),
    fetchBackendData(event, '/api/v3/mangas/{id}/volumes', { path: { id } }),
    fetchBackendData(event, '/api/v3/mangas/{id}/sets', { path: { id } }),
    fetchBackendData(event, '/api/v3/mangas/{id}/people', { path: { id } }),
    fetchBackendData(event, '/api/v3/mangas/{id}/producers', { path: { id } }),
    fetchBackendData(event, '/api/v3/mangas/{id}/characters', { path: { id } }),
    fetchBackendData(event, '/api/v3/mangas/{id}/relations', { path: { id } }),
    fetchBackendData(event, '/api/v3/mangas/{id}/tags', { path: { id } }),
    fetchBackendData(event, '/api/v3/mangas/{id}/rates/statistics', { path: { id } }),
    fetchBackendData(event, '/api/v3/mangas/{id}/rates', {
      path: { id },
      query: { page: 1, page_size: 12, sort: 'hot', has_content: true },
    }),
    fetchBackendData(event, '/api/v3/mangas/{id}/rate', { path: { id } }).catch(() => null),
    fetchBackendData(event, '/api/v3/reader/mangas/{manga_id}/progress', {
      path: { manga_id: id },
    }).catch(() => null),
    fetchBackendData(event, '/api/v3/user/me/favorite/mangas/{manga_id}', {
      path: { manga_id: id },
    }).catch(() => null),
    fetchBackendData(event, '/api/v3/mangas/{id}/contributors', { path: { id } }),
    fetchBackendData(event, '/api/v3/mangas/{id}/collectors', { path: { id } }).catch(() => null),
  ])

  return {
    manga,
    chapters,
    volumes,
    sets,
    people,
    producers,
    characters,
    relations,
    tags,
    rate_stats,
    top_rates,
    my_rate,
    progress,
    favorite,
    contributors,
    collectors,
  }
}

export type MangaPageData = Awaited<ReturnType<typeof handler>>
export default definePageBffHandler(handler, {
  mergedRedirect: id => `/mangas/${id}`,
})
