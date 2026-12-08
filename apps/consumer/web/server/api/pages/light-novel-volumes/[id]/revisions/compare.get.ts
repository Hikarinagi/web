import { getRouterParam, type H3Event } from 'h3'
import { fetchBackendData } from '../../../../../utils/backend-api'
import { definePageBffHandler } from '../../../../../utils/page-bff'
import { readRevisions } from '../../../../../utils/page-query'

async function handler(event: H3Event) {
  const id = Number(getRouterParam(event, 'id'))
  const query = readRevisions(event)

  const [volume, comparison] = await Promise.all([
    fetchBackendData(event, '/api/v3/light-novel-volumes/{id}', { path: { id } }),
    fetchBackendData(event, '/api/v3/light-novel-volumes/{id}/comparison', { path: { id }, query }),
  ])

  return {
    title: volume.name_cn || volume.name || volume.volume_label || null,
    volume_id: volume.id,
    comparison,
  }
}

export type LightNovelVolumeComparisonPageData = Awaited<ReturnType<typeof handler>>
export default definePageBffHandler(handler, {
  mergedRedirect: id => `/light-novel-volumes/${id}/revisions`,
})
