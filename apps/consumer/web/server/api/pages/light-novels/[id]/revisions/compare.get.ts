import { getRouterParam, type H3Event } from 'h3'
import { fetchBackendData } from '../../../../../utils/backend-api'
import { definePageBffHandler } from '../../../../../utils/page-bff'
import { readRevisions } from '../../../../../utils/page-query'

async function handler(event: H3Event) {
  const id = Number(getRouterParam(event, 'id'))
  const query = readRevisions(event)

  const [lightNovel, comparison] = await Promise.all([
    fetchBackendData(event, '/api/v3/light-novels/{id}', { path: { id } }),
    fetchBackendData(event, '/api/v3/light-novels/{id}/comparison', { path: { id }, query }),
  ])

  return { title: lightNovel.name_cn || lightNovel.name, comparison }
}

export type LightNovelComparisonPageData = Awaited<ReturnType<typeof handler>>
export default definePageBffHandler(handler, {
  mergedRedirect: id => `/light-novels/${id}/revisions`,
})
