import { getRouterParam, type H3Event } from 'h3'
import { fetchBackendData } from '../../../../../utils/backend-api'
import { definePageBffHandler } from '../../../../../utils/page-bff'
import { readRevisions } from '../../../../../utils/page-query'

async function handler(event: H3Event) {
  const id = Number(getRouterParam(event, 'id'))
  const query = readRevisions(event)

  const [manga, comparison] = await Promise.all([
    fetchBackendData(event, '/api/v3/mangas/{id}', { path: { id } }),
    fetchBackendData(event, '/api/v3/mangas/{id}/comparison', { path: { id }, query }),
  ])

  return { title: manga.name_cn || manga.name, comparison }
}

export type MangaComparisonPageData = Awaited<ReturnType<typeof handler>>
export default definePageBffHandler(handler, {
  mergedRedirect: id => `/mangas/${id}/revisions`,
})
