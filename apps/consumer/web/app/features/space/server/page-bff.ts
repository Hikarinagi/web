import { getQuery, type H3Event } from 'h3'
import { FEED_PAGE_SIZE, type FeedResponse } from '~/features/feed/feed'
import { readSpaceRouteQuery } from '~/features/space/route'
import {
  MANAGED_CONTENT_PAGE_SIZE,
  RATE_STATUS_FILTERS,
  RATE_WORK_FILTERS,
  SPACE_BOOKSHELF_PAGE_SIZE,
  SPACE_CONTENT_PAGE_SIZE,
  SPACE_CONTRIBUTION_PAGE_SIZE,
  SPACE_FOLLOW_PAGE_SIZE,
  SPACE_HISTORY_PAGE_SIZE,
  SPACE_RATE_PAGE_SIZE,
  type BookshelfShelfKey,
  type ManagedContentPage,
  type SpaceBookshelfTabData,
  type SpaceCollectionCard,
  type SpaceCollectionItem,
  type SpaceContentPage,
  type SpaceContributionPage,
  type SpaceFollowedPage,
  type SpaceFollowListKey,
  type SpaceFollowPage,
  type SpaceHistoryTabData,
  type SpaceRatePage,
  type SpaceTabKey,
} from '~/features/space/space'
import { topVotedMedia, type HikariImageSource } from '~/utils/media/image'
import { fetchBackendData } from '~~/server/utils/backend-api'
import { readPage } from '~~/server/utils/page-query'

export function readTab(event: H3Event): SpaceTabKey {
  return readSpaceRouteQuery(getQuery(event)).tab
}

export async function fetchShell(event: H3Event, id: number) {
  const [me, profile, statistics, going] = await Promise.all([
    fetchBackendData(event, '/api/v3/user/me').catch(() => null),
    fetchBackendData(event, '/api/v3/user/{id}', { path: { id } }),
    fetchBackendData(event, '/api/v3/user/{id}/statistics', { path: { id } }),
    fetchBackendData(event, '/api/v3/user/{id}/rates', {
      path: { id },
      query: { page: 1, page_size: 8, status: 'GOING' },
    }),
  ])

  const is_self = me?.id === id
  const check_in = is_self
    ? await fetchBackendData(event, '/api/v3/user/me/check-ins/status').catch(() => null)
    : null

  return { is_self, profile, statistics, going, check_in }
}

export async function fetchTab(event: H3Event, id: number, tab: SpaceTabKey, is_self: boolean) {
  const page = readPage(event)
  const tabData: {
    feed: FeedResponse | null
    contents: SpaceContentPage | null
    managed: ManagedContentPage | null
    rates: SpaceRatePage | null
    collections: SpaceCollectionCard[] | null
    contributions: SpaceContributionPage | null
    following: SpaceFollowPage | null
    followers: SpaceFollowPage | null
    producers: SpaceFollowedPage | null
    people: SpaceFollowedPage | null
    bookshelf: SpaceBookshelfTabData | null
    history: SpaceHistoryTabData | null
  } = {
    feed: null,
    contents: null,
    managed: null,
    rates: null,
    collections: null,
    contributions: null,
    following: null,
    followers: null,
    producers: null,
    people: null,
    bookshelf: null,
    history: null,
  }

  if (tab === 'feed') {
    tabData.feed = await fetchBackendData(event, '/api/v3/user/{id}/feed', {
      path: { id },
      query: { limit: FEED_PAGE_SIZE },
    })
  } else if (tab === 'articles') {
    tabData.contents = await fetchBackendData(event, '/api/v3/user/{id}/contents', {
      path: { id },
      query: { page, page_size: SPACE_CONTENT_PAGE_SIZE, content_type: 'article' },
    })
  } else if (tab === 'my-posts' && is_self) {
    tabData.managed = await fetchBackendData(event, '/api/v3/user/me/contents', {
      query: { page, page_size: MANAGED_CONTENT_PAGE_SIZE, type: 'post' },
    })
  } else if (tab === 'my-articles' && is_self) {
    tabData.managed = await fetchBackendData(event, '/api/v3/user/me/contents', {
      query: { page, page_size: MANAGED_CONTENT_PAGE_SIZE, type: 'article' },
    })
  } else if (tab === 'rates') {
    const { work, status } = readSpaceRouteQuery(getQuery(event))
    const workType = RATE_WORK_FILTERS.find(f => f.key === work)?.workType
    const rateStatus = RATE_STATUS_FILTERS.find(f => f.key === status)?.status
    tabData.rates = await fetchBackendData(event, '/api/v3/user/{id}/rates', {
      path: { id },
      query: {
        page,
        page_size: SPACE_RATE_PAGE_SIZE,
        ...(workType ? { work_type: workType } : {}),
        ...(rateStatus ? { status: rateStatus } : {}),
      },
    })
  } else if (tab === 'collections') {
    tabData.collections = await fetchCollectionCards(event, id)
  } else if (tab === 'contributions') {
    tabData.contributions = await fetchBackendData(event, '/api/v3/user/{id}/contributions', {
      path: { id },
      query: { page, page_size: SPACE_CONTRIBUTION_PAGE_SIZE },
    })
  } else if (tab === 'follows') {
    const { list } = readSpaceRouteQuery(getQuery(event))
    const queryOf = (key: SpaceFollowListKey) => ({
      page: key === list ? page : 1,
      page_size: SPACE_FOLLOW_PAGE_SIZE,
    })
    const [following, followers, producers, people] = await Promise.all([
      fetchBackendData(event, '/api/v3/user/{id}/following', {
        path: { id },
        query: queryOf('following'),
      }),
      fetchBackendData(event, '/api/v3/user/{id}/followers', {
        path: { id },
        query: queryOf('followers'),
      }),
      is_self
        ? fetchBackendData(event, '/api/v3/user/me/following/producers', {
            query: queryOf('producers'),
          }).catch(() => null)
        : null,
      is_self
        ? fetchBackendData(event, '/api/v3/user/me/following/people', {
            query: queryOf('people'),
          }).catch(() => null)
        : null,
    ])
    tabData.following = following
    tabData.followers = followers
    tabData.producers = producers
    tabData.people = people
  } else if (tab === 'bookshelf' && is_self) {
    tabData.bookshelf = await fetchBookshelf(event, page)
  } else if (tab === 'history' && is_self) {
    tabData.history = await fetchHistory(event, page)
  }

  return { active_tab: tab, ...tabData }
}

async function fetchBookshelf(event: H3Event, page: number): Promise<SpaceBookshelfTabData> {
  const route = readSpaceRouteQuery(getQuery(event))
  const { view } = route
  const shelf = route.shelf ?? (await latestShelf(event))
  const query = { page, page_size: SPACE_BOOKSHELF_PAGE_SIZE, status: view }
  const recent = { page: 1, page_size: 12 }
  const [list, counts, history] = await Promise.all(
    shelf === 'manga'
      ? ([
          fetchBackendData(event, '/api/v3/reader/me/manga/shelf', { query }),
          fetchBackendData(event, '/api/v3/reader/me/manga/shelf/counts'),
          view === 'going'
            ? fetchBackendData(event, '/api/v3/reader/me/manga/history', { query: recent })
            : null,
        ] as const)
      : ([
          fetchBackendData(event, '/api/v3/reader/me/shelf', { query }),
          fetchBackendData(event, '/api/v3/reader/me/shelf/counts'),
          view === 'going'
            ? fetchBackendData(event, '/api/v3/reader/me/history', { query: recent })
            : null,
        ] as const),
  )
  const loose = (history?.items ?? [])
    .filter(item => !item.on_shelf && item.my_status === null)
    .slice(0, 3)
  return { shelf, view, list, counts, loose }
}

async function fetchHistory(event: H3Event, page: number): Promise<SpaceHistoryTabData> {
  const shelf = readSpaceRouteQuery(getQuery(event)).shelf ?? (await latestShelf(event))
  const query = { page, page_size: SPACE_HISTORY_PAGE_SIZE }
  if (shelf === 'manga') {
    const list = await fetchBackendData(event, '/api/v3/reader/me/manga/history', { query })
    return { shelf, list, stats: null }
  }
  const [list, stats] = await Promise.all([
    fetchBackendData(event, '/api/v3/reader/me/history', { query }),
    fetchBackendData(event, '/api/v3/reader/me/stats'),
  ])
  return { shelf, list, stats }
}

async function latestShelf(event: H3Event): Promise<BookshelfShelfKey> {
  const query = { page: 1, page_size: 1 }
  const [novels, mangas] = await Promise.all([
    fetchBackendData(event, '/api/v3/reader/me/history', { query }),
    fetchBackendData(event, '/api/v3/reader/me/manga/history', { query }),
  ])
  return (novels.items[0]?.last_read ?? '') > (mangas.items[0]?.last_read ?? '') ? 'novel' : 'manga'
}

export function collectionItemCover(item: SpaceCollectionItem): HikariImageSource | null {
  if (item.type === 'galgame') {
    return topVotedMedia(item.galgame?.covers)
  }
  if (item.type === 'light_novel') {
    return topVotedMedia(item.light_novel?.covers)
  }
  if (item.type === 'manga') {
    return topVotedMedia(item.manga?.covers)
  }
  if (item.type === 'article') return item.article?.cover?.src ?? null
  if (item.type === 'post') return item.post?.covers?.[0]?.media?.src ?? null
  return null
}

async function fetchCollectionCards(event: H3Event, id: number): Promise<SpaceCollectionCard[]> {
  const collections = await fetchBackendData(event, '/api/v3/favorite-collections', {
    query: { owner_id: id },
  })
  return Promise.all(
    collections.map(async collection => {
      const preview = await fetchBackendData(
        event,
        '/api/v3/favorite-collections/{collection_id}/items',
        { path: { collection_id: collection.id }, query: { page: 1, page_size: 4 } },
      ).catch(() => null)
      const cover_previews = (preview?.items ?? [])
        .map(collectionItemCover)
        .filter((src): src is NonNullable<HikariImageSource> => Boolean(src))
      return { ...collection, cover_previews }
    }),
  )
}
