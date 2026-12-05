import type { ApiData, ApiQuery, components } from '@hikarinagi/api-contract/v3'
import { readPageQuery } from '#shared/utils/query'
import type { TagFilterGroup } from '~/features/browse/filter'
import { encodeTagGroup, normalizeTagGroups, readTagGroups } from '~/features/browse/tag-groups'
import { readYears, writeYears } from '~/features/browse/years'
import type { MessageKey } from '~~/i18n/keys'

export const MANGA_BROWSE_PAGE_SIZE = 40

export type MangaSummary = components['schemas']['MangaSummaryDto']
export type MangaListItem = ApiData<'/api/v3/mangas', 'get'>['items'][number]
export type MangaSortField = NonNullable<ApiQuery<'/api/v3/mangas', 'get'>['sort_field']>
export type MangaSortOrder = NonNullable<ApiQuery<'/api/v3/mangas', 'get'>['sort_order']>
export type MangaRegion = NonNullable<ApiQuery<'/api/v3/mangas', 'get'>['region']>
export type MangaAudience = NonNullable<ApiQuery<'/api/v3/mangas', 'get'>['audience']>
export type MangaPublicationStatus = components['schemas']['PublicationStatus']
export type { TagFilterGroup, TagFilterOp, TagMatchMode } from '~/features/browse/filter'
export { encodeTagGroup, tagIdsOf } from '~/features/browse/tag-groups'

export interface MangaBrowseState {
  page: number
  page_size: number
  sort_field: MangaSortField
  sort_order: MangaSortOrder
  region?: MangaRegion
  audience?: MangaAudience
  publication_status?: MangaPublicationStatus
  years: number[]
  magazine_id?: number
  tag?: string
  tag_groups: TagFilterGroup[]
  genre: string[]
}

export const MANGA_SORT_OPTIONS: {
  label: MessageKey
  sort_field: MangaSortField
  sort_order: MangaSortOrder
  value: string
}[] = [
  {
    label: 'common.recentlyUpdated',
    sort_field: 'latest_chapter_at',
    sort_order: 'desc',
    value: 'latest_chapter_at:desc',
  },
  { label: 'manga.explore.sort.heat', sort_field: 'heat', sort_order: 'desc', value: 'heat:desc' },
  {
    label: 'common.recentlyAdded',
    sort_field: 'created_at',
    sort_order: 'desc',
    value: 'created_at:desc',
  },
  {
    label: 'manga.explore.sort.publicationDesc',
    sort_field: 'publication_date',
    sort_order: 'desc',
    value: 'publication_date:desc',
  },
  {
    label: 'manga.explore.sort.publicationAsc',
    sort_field: 'publication_date',
    sort_order: 'asc',
    value: 'publication_date:asc',
  },
  { label: 'common.title', sort_field: 'name', sort_order: 'asc', value: 'name:asc' },
]

export const MANGA_REGION_OPTIONS: { label: MessageKey; value: MangaRegion }[] = [
  { label: 'manga.explore.region.jp', value: 'jp' },
  { label: 'manga.explore.region.kr', value: 'kr' },
  { label: 'manga.explore.region.cn', value: 'cn' },
  { label: 'common.other', value: 'other' },
]

export const MANGA_AUDIENCE_OPTIONS: { label: MessageKey; value: MangaAudience }[] = [
  { label: 'code.mangaAudience.SHONEN', value: 'SHONEN' },
  { label: 'code.mangaAudience.SEINEN', value: 'SEINEN' },
  { label: 'code.mangaAudience.SHOJO', value: 'SHOJO' },
  { label: 'code.mangaAudience.JOSEI', value: 'JOSEI' },
]

export const MANGA_STATUS_FILTERS: MangaPublicationStatus[] = ['ONGOING', 'COMPLETED', 'HIATUS']

const SORT_FIELDS: MangaSortField[] = [
  'latest_chapter_at',
  'created_at',
  'publication_date',
  'views',
  'name',
  'bangumi_rank',
  'heat',
]
const SORT_ORDERS: MangaSortOrder[] = ['asc', 'desc']
const REGIONS: MangaRegion[] = ['jp', 'kr', 'cn', 'other']
const AUDIENCES: MangaAudience[] = ['SHONEN', 'SEINEN', 'SHOJO', 'JOSEI']
const LEGACY_DECADES: Record<string, string> = {
  '2020s': '2020-2029',
  '2010s': '2010-2019',
  '2000s': '2000-2009',
  earlier: '1900-1999',
}

export function readBrowseQuery(query: Record<string, unknown>): MangaBrowseState {
  const sort = readString(query.sort)
  const [rawField, rawOrder] = sort?.split(':') ?? []
  const sort_field = SORT_FIELDS.includes(rawField as MangaSortField)
    ? (rawField as MangaSortField)
    : 'latest_chapter_at'
  const sort_order = SORT_ORDERS.includes(rawOrder as MangaSortOrder)
    ? (rawOrder as MangaSortOrder)
    : 'desc'

  return {
    page: readPageQuery(query),
    page_size: MANGA_BROWSE_PAGE_SIZE,
    sort_field,
    sort_order,
    region: REGIONS.find(item => item === readString(query.region)),
    audience: AUDIENCES.find(item => item === readString(query.audience)?.toUpperCase()),
    publication_status: MANGA_STATUS_FILTERS.find(
      item => item === readString(query.status)?.toUpperCase(),
    ),
    years: readYears(
      [readString(query.years), LEGACY_DECADES[readString(query.decade) ?? '']]
        .filter(Boolean)
        .join(','),
    ),
    magazine_id: readInt(query.magazine_id),
    tag: readString(query.tag)?.trim() || undefined,
    tag_groups: readTagGroups(query.tag_groups),
    genre: readStrings(query.genre),
  }
}

export function browseBff(state: MangaBrowseState): `/api/pages/${string}` {
  return buildPath('/api/pages/mangas/browse', state) as `/api/pages/${string}`
}

export function browseRoute(state: MangaBrowseState): string {
  return buildPath('/mangas/browse', state)
}

export function tagRoute(tagId: number): string {
  return browseRoute({
    ...readBrowseQuery({}),
    tag_groups: [{ op: 'include', match: 'and', tag_ids: [tagId] }],
  })
}

export function sortValue(state: Pick<MangaBrowseState, 'sort_field' | 'sort_order'>): string {
  return `${state.sort_field}:${state.sort_order}`
}

export function titleOf(manga: Pick<MangaSummary, 'name' | 'name_cn'>): string {
  return manga.name_cn || manga.name
}

function buildPath(base: string, state: MangaBrowseState): string {
  const query = new URLSearchParams()
  if (state.page > 1) query.set('page', String(state.page))
  if (sortValue(state) !== 'latest_chapter_at:desc') query.set('sort', sortValue(state))
  if (state.region) query.set('region', state.region)
  if (state.audience) query.set('audience', state.audience.toLowerCase())
  if (state.publication_status) query.set('status', state.publication_status.toLowerCase())
  const years = writeYears(state.years)
  if (years) query.set('years', years)
  if (state.magazine_id) query.set('magazine_id', String(state.magazine_id))
  if (state.tag) query.set('tag', state.tag)
  if (state.genre.length) query.set('genre', state.genre.join(','))
  for (const group of normalizeTagGroups(state.tag_groups)) {
    query.append('tag_groups', encodeTagGroup(group))
  }

  const search = query.toString()
  return `${base}${search ? `?${search}` : ''}`
}

function readString(value: unknown): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value
  return typeof raw === 'string' ? raw : undefined
}

function readInt(value: unknown): number | undefined {
  const raw = readString(value)
  const num = raw != null ? Number(raw) : Number.NaN
  return Number.isInteger(num) && num > 0 ? num : undefined
}

function readStrings(value: unknown): string[] {
  if (value == null) return []
  const raw = Array.isArray(value) ? value : String(value).split(',')
  return raw.map(item => String(item).trim()).filter(Boolean)
}
