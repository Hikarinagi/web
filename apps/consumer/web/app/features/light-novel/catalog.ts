import type { ApiData } from '@hikarinagi/api-contract/v3'
import type { MessageKey } from '~~/i18n/keys'

export const CATALOG_PAGE_SIZE = 24

export const CATALOG_SORTS = [
  { value: 'recent', label: 'lightNovel.catalog.sort.recent' },
  { value: 'views', label: 'common.popular' },
  { value: 'publication', label: 'lightNovel.catalog.sort.publication' },
] as const satisfies ReadonlyArray<{ value: string; label: MessageKey }>

export type CatalogSort = (typeof CATALOG_SORTS)[number]['value']

export type LightNovelRelationItem = ApiData<
  '/api/v3/producers/{id}/light-novels',
  'get'
>['items'][number]

export interface CatalogMasthead {
  eyebrow: MessageKey
  name: string
  sub: string | null
  image: { src: string; width: number | null; height: number | null } | null
  shape: 'square' | 'circle'
  meta: string[]
  established: string | null
  website: string | null
}
