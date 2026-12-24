import type { ApiData } from '@hikarinagi/api-contract/v3'
import type { FavoriteEntityType } from '~/features/favorite/entity'

export type CollectorSummary = ApiData<'/api/v3/galgames/{id}/collectors', 'get'>
export type CollectorFolder = CollectorSummary['folders'][number]
export type CollectorPage = ApiData<'/api/v3/galgames/{id}/collectors/people', 'get'>
export type Collector = CollectorPage['items'][number]
export type CollectorResource = 'galgames' | 'light-novels' | 'mangas'

export const COLLECTOR_ENTITY = {
  galgames: 'galgame',
  'light-novels': 'light_novel',
  mangas: 'manga',
} as const satisfies Record<CollectorResource, FavoriteEntityType>

export function collectionPath(ownerId: number, collectionId: number) {
  return `/space/${ownerId}/favorites/${collectionId}`
}

export async function fetchCollectors(resource: CollectorResource, id: number) {
  return hikariRequest(
    `/api/v3/${resource}/{id}/collectors` as '/api/v3/galgames/{id}/collectors',
    { path: { id }, toast: false },
  )
}

export async function fetchCollectorPage(resource: CollectorResource, id: number, page: number) {
  return hikariRequest(
    `/api/v3/${resource}/{id}/collectors/people` as '/api/v3/galgames/{id}/collectors/people',
    { path: { id }, query: { page, page_size: 20 }, toast: false },
  )
}
