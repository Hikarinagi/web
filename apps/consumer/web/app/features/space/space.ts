import type { ApiData } from '@hikarinagi/api-contract/v3'
import type { HikariImageSource } from '~/utils/media/image'
import type { MessageKey } from '~~/i18n/keys'

export type SpaceRateItem = ApiData<'/api/v3/user/{id}/rates', 'get'>['items'][number]
export type SpaceRatePage = ApiData<'/api/v3/user/{id}/rates', 'get'>
export type SpaceContribution = ApiData<'/api/v3/user/{id}/contributions', 'get'>['items'][number]
export type SpaceContributionPage = ApiData<'/api/v3/user/{id}/contributions', 'get'>
export type SpaceContent = ApiData<'/api/v3/user/{id}/contents', 'get'>['items'][number]
export type SpaceContentPage = ApiData<'/api/v3/user/{id}/contents', 'get'>
export type SpaceFollowPage = ApiData<'/api/v3/user/{id}/following', 'get'>
export type SpaceFollowedPage = ApiData<'/api/v3/user/me/following/people', 'get'>
export type SpaceGalgameFavoritePage = ApiData<'/api/v3/user/{id}/favorite/galgames', 'get'>
export type SpaceLightNovelFavoritePage = ApiData<'/api/v3/user/{id}/favorite/lightnovels', 'get'>
export type SpaceBookshelfPage = ApiData<'/api/v3/reader/me/shelf', 'get'>
export type SpaceBookshelfItem = ApiData<'/api/v3/reader/me/shelf', 'get'>['items'][number]
export type SpaceReadingStats = ApiData<'/api/v3/reader/me/stats', 'get'>
export type SpaceMangaShelfPage = ApiData<'/api/v3/reader/me/manga/shelf', 'get'>
export type SpaceMangaShelfItem = ApiData<'/api/v3/reader/me/manga/shelf', 'get'>['items'][number]
export type SpaceShelfCounts = ApiData<'/api/v3/reader/me/shelf/counts', 'get'>
export interface SpaceBookshelfTabData {
  shelf: BookshelfShelfKey
  view: BookshelfViewKey
  list: SpaceBookshelfPage | SpaceMangaShelfPage
  counts: SpaceShelfCounts
  loose: (SpaceBookshelfItem | SpaceMangaShelfItem)[]
}
export interface SpaceHistoryTabData {
  shelf: BookshelfShelfKey
  list: SpaceBookshelfPage | SpaceMangaShelfPage
  stats: SpaceReadingStats | null
}
export type FavoriteCollectionListItem = ApiData<'/api/v3/favorite-collections', 'get'>[number]
export type SpaceCollectionCard = FavoriteCollectionListItem & {
  cover_previews: HikariImageSource[]
}
export type SpaceCollectionItem = ApiData<
  '/api/v3/favorite-collections/{collection_id}/items',
  'get'
>['items'][number]
export type SpaceCollectionItemPage = ApiData<
  '/api/v3/favorite-collections/{collection_id}/items',
  'get'
>
export type SpaceCollectionDetail = ApiData<'/api/v3/favorite-collections/{collection_id}', 'get'>

export const COLLECTION_TYPE_FILTERS = [
  { key: 'all', label: 'common.all' },
  { key: 'galgame', label: 'code.contentType.galgame' },
  { key: 'light_novel', label: 'code.contentType.light_novel' },
  { key: 'manga', label: 'code.contentType.manga' },
  { key: 'article', label: 'code.contentType.article' },
  { key: 'post', label: 'code.contentType.post' },
] as const satisfies readonly { key: string; label: MessageKey }[]

export type CollectionTypeFilterKey = (typeof COLLECTION_TYPE_FILTERS)[number]['key']
export type ManagedContentPage = ApiData<'/api/v3/user/me/contents', 'get'>
export type ManagedContentItem = ApiData<'/api/v3/user/me/contents', 'get'>['items'][number]

export const SPACE_CONTENT_PAGE_SIZE = 10
export const MANAGED_CONTENT_PAGE_SIZE = 10
export const SPACE_RATE_PAGE_SIZE = 10
export const SPACE_FAVORITE_PAGE_SIZE = 12
export const SPACE_COLLECTION_ITEM_PAGE_SIZE = 24
export const SPACE_CONTRIBUTION_PAGE_SIZE = 12
export const SPACE_FOLLOW_PAGE_SIZE = 12
export const SPACE_BOOKSHELF_PAGE_SIZE = 24
export const SPACE_HISTORY_PAGE_SIZE = 20

export const MANAGED_STATUS_FILTERS = [
  { key: 'all', label: 'common.all', tone: 'neutral' },
  { key: 'PUBLISHED', label: 'space.manage.status.PUBLISHED', tone: 'success' },
  { key: 'DRAFT', label: 'space.manage.status.DRAFT', tone: 'neutral' },
  { key: 'PENDING', label: 'space.manage.status.PENDING', tone: 'warning' },
  { key: 'REJECTED', label: 'space.manage.status.REJECTED', tone: 'danger' },
] as const satisfies readonly { key: string; label: MessageKey; tone: string }[]

export type ManagedStatusFilterKey = (typeof MANAGED_STATUS_FILTERS)[number]['key']

export function managedStatusBadge(status: string) {
  return MANAGED_STATUS_FILTERS.find(f => f.key === status)
}

export function managedEditLabel(item: ManagedContentItem): MessageKey {
  return item.status === 'DRAFT' ? 'common.continueEditing' : 'common.edit'
}

export function managedTypeLabel(item: ManagedContentItem): MessageKey {
  return item.content_type === 'post' ? 'common.kind.post' : 'common.kind.article'
}

export function managedViewPath(item: ManagedContentItem): string {
  return item.content_type === 'post' ? `/posts/${item.id}` : `/articles/${item.id}`
}

export const SPACE_TABS = [
  { key: 'feed', label: 'space.tabs.feed' },
  { key: 'articles', label: 'common.kind.article', selfHidden: true },
  { key: 'my-posts', label: 'common.kind.post', selfOnly: true },
  { key: 'my-articles', label: 'common.kind.article', selfOnly: true },
  { key: 'rates', label: 'common.status' },
  { key: 'collections', label: 'common.favorite' },
  { key: 'contributions', label: 'space.tabs.contributions' },
  { key: 'follows', label: 'common.follow' },
  { key: 'bookshelf', label: 'space.tabs.bookshelf', selfOnly: true },
] as const satisfies readonly {
  key: string
  label: MessageKey
  selfOnly?: boolean
  selfHidden?: boolean
}[]

export type SpaceMenuKey = (typeof SPACE_TABS)[number]['key']
export type SpaceTabKey = SpaceMenuKey | 'history'

export const SPACE_FOLLOW_LISTS = ['following', 'producers', 'people', 'followers'] as const

export type SpaceFollowListKey = (typeof SPACE_FOLLOW_LISTS)[number]

export const SPACE_WIDE_TABS: ReadonlySet<SpaceTabKey> = new Set([
  'my-posts',
  'my-articles',
  'bookshelf',
  'history',
])

export const BOOKSHELF_SHELVES = [
  { key: 'novel', label: 'common.kind.lightNovel' },
  { key: 'manga', label: 'common.kind.manga' },
] as const satisfies readonly { key: string; label: MessageKey }[]

export type BookshelfShelfKey = (typeof BOOKSHELF_SHELVES)[number]['key']

export const BOOKSHELF_VIEWS = [
  {
    key: 'going',
    label: { novel: 'code.lightNovelRateStatus.GOING', manga: 'code.mangaRateStatus.GOING' },
  },
  {
    key: 'plan',
    label: { novel: 'code.lightNovelRateStatus.PLAN', manga: 'code.mangaRateStatus.PLAN' },
  },
] as const satisfies readonly { key: string; label: Record<BookshelfShelfKey, MessageKey> }[]

export type BookshelfViewKey = (typeof BOOKSHELF_VIEWS)[number]['key']

export function readingTimeHours(ms: number): string {
  const hours = ms / 3_600_000
  if (hours <= 0) return '0'
  return hours < 10 ? hours.toFixed(1) : String(Math.round(hours))
}

const GALGAME_STATUS = {
  PLAN: 'code.galgameRateStatus.PLAN',
  GOING: 'code.galgameRateStatus.GOING',
  COMPLETED: 'code.galgameRateStatus.COMPLETED',
  ON_HOLD: 'code.galgameRateStatus.ON_HOLD',
  DROPPED: 'code.galgameRateStatus.DROPPED',
} satisfies Record<string, MessageKey>
const LIGHT_NOVEL_STATUS = {
  PLAN: 'code.lightNovelRateStatus.PLAN',
  GOING: 'code.lightNovelRateStatus.GOING',
  COMPLETED: 'code.lightNovelRateStatus.COMPLETED',
  ON_HOLD: 'code.lightNovelRateStatus.ON_HOLD',
  DROPPED: 'code.lightNovelRateStatus.DROPPED',
} satisfies Record<string, MessageKey>
const MANGA_STATUS = {
  PLAN: 'code.mangaRateStatus.PLAN',
  GOING: 'code.mangaRateStatus.GOING',
  COMPLETED: 'code.mangaRateStatus.COMPLETED',
  ON_HOLD: 'code.mangaRateStatus.ON_HOLD',
  DROPPED: 'code.mangaRateStatus.DROPPED',
} satisfies Record<string, MessageKey>

export function rateStatusLabel(workType: string, status: string | null): MessageKey | null {
  if (!status) return null
  const table: Record<string, MessageKey> =
    workType === 'GALGAME'
      ? GALGAME_STATUS
      : workType === 'MANGA'
        ? MANGA_STATUS
        : LIGHT_NOVEL_STATUS
  return table[status] ?? null
}

export { RATE_DIMENSION_LABELS } from '~/features/rate/dimensions'

const NEUTRAL_STATUS = {
  PLAN: 'space.rateStatus.PLAN',
  GOING: 'space.rateStatus.GOING',
  COMPLETED: 'space.rateStatus.COMPLETED',
  ON_HOLD: 'space.rateStatus.ON_HOLD',
  DROPPED: 'space.rateStatus.DROPPED',
} satisfies Record<string, MessageKey>

export const RATE_WORK_FILTERS = [
  { key: 'all', label: 'common.all', workType: null },
  { key: 'galgame', label: 'code.workType.GALGAME', workType: 'GALGAME' },
  { key: 'light_novel', label: 'code.workType.LIGHT_NOVEL', workType: 'LIGHT_NOVEL' },
  { key: 'manga', label: 'code.workType.MANGA', workType: 'MANGA' },
] as const satisfies readonly { key: string; label: MessageKey; workType: string | null }[]

export type RateWorkFilterKey = (typeof RATE_WORK_FILTERS)[number]['key']

export const RATE_STATUS_FILTERS = [
  { key: 'all', status: null },
  { key: 'going', status: 'GOING' },
  { key: 'completed', status: 'COMPLETED' },
  { key: 'plan', status: 'PLAN' },
  { key: 'on_hold', status: 'ON_HOLD' },
  { key: 'dropped', status: 'DROPPED' },
] as const

export type RateStatusFilterKey = (typeof RATE_STATUS_FILTERS)[number]['key']

const RATE_STATUS_FILTER_LABELS = {
  all: NEUTRAL_STATUS,
  galgame: GALGAME_STATUS,
  light_novel: LIGHT_NOVEL_STATUS,
  manga: MANGA_STATUS,
} satisfies Record<RateWorkFilterKey, Record<string, MessageKey>>

export function rateStatusFilterLabel(
  work: RateWorkFilterKey,
  key: RateStatusFilterKey,
): MessageKey {
  const status = RATE_STATUS_FILTERS.find(f => f.key === key)?.status
  return status ? RATE_STATUS_FILTER_LABELS[work][status] : 'common.all'
}

export type SpaceRateStatusCounts = ApiData<
  '/api/v3/user/{id}/statistics',
  'get'
>['rate_status_counts']

export function rateStatusBuckets(counts: SpaceRateStatusCounts, work: RateWorkFilterKey) {
  return work === 'all' ? counts : counts.by_work_type[work]
}

const RESOURCE_LABEL: Record<string, MessageKey> = {
  GALGAME: 'code.workType.GALGAME',
  LIGHT_NOVEL: 'code.workType.LIGHT_NOVEL',
  LIGHT_NOVEL_VOLUME: 'space.contribution.resource.LIGHT_NOVEL_VOLUME',
  MANGA: 'code.workType.MANGA',
  MANGA_VOLUME: 'space.contribution.resource.MANGA_VOLUME',
  PERSON: 'common.kind.person',
  CHARACTER: 'common.kind.character',
  PRODUCER: 'common.kind.producer',
  TAG: 'space.contribution.resource.TAG',
}

export function contributionResourceLabel(type: string): MessageKey | null {
  return RESOURCE_LABEL[type] ?? null
}

const RESOURCE_PATH: Record<string, string> = {
  GALGAME: '/galgames',
  LIGHT_NOVEL: '/light-novels',
  LIGHT_NOVEL_VOLUME: '/light-novel-volumes',
  MANGA: '/mangas',
  MANGA_VOLUME: '/manga-volumes',
  PERSON: '/people',
  CHARACTER: '/characters',
  PRODUCER: '/producers',
}

export function contributionDetailPath(type: string, id: number | null): string | null {
  const base = RESOURCE_PATH[type]
  return base && id ? `${base}/${id}` : null
}

export const CONTRIBUTION_TYPE_FILTERS = [
  { type: 'CHARACTER', label: 'common.kind.character', countKey: 'edited_character_count' },
  { type: 'GALGAME', label: 'code.workType.GALGAME', countKey: 'edited_galgame_count' },
  { type: 'PERSON', label: 'common.kind.person', countKey: 'edited_person_count' },
  { type: 'PRODUCER', label: 'common.kind.producer', countKey: 'edited_producer_count' },
  {
    type: 'LIGHT_NOVEL',
    label: 'code.workType.LIGHT_NOVEL',
    countKey: 'edited_light_novel_count',
  },
  {
    type: 'LIGHT_NOVEL_VOLUME',
    label: 'common.bookVolume',
    countKey: 'edited_light_novel_volume_count',
  },
] as const satisfies readonly { type: string; label: MessageKey; countKey: string }[]

export function contentPath(content: SpaceContent): string {
  return content.content_type === 'article' ? `/articles/${content.id}` : `/posts/${content.id}`
}
