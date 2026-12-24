import type { MessageKey } from '~~/i18n/keys'
import { FEED_PAGE_SIZE, type FeedResponse, type FeedScope } from './feed'

export type FeedFetch = (cursor: string | null) => Promise<FeedResponse>

export interface FeedSource {
  key: string
  storeId: string
  seed: () => FeedResponse | undefined
  fetch: FeedFetch
  emptyText: string
  guard?: () => boolean
  singleAuthor?: boolean
}

const HOME_EMPTY_TEXT = {
  recommend: 'feed.empty.recommend',
  latest: 'feed.empty.latest',
  all: 'feed.empty.all',
  following: 'feed.empty.following',
} satisfies Record<FeedScope, MessageKey>

export function homeFeedSource(scope: FeedScope, seed: () => FeedResponse | undefined): FeedSource {
  const auth = scope === 'following' ? useAuthStore() : null
  return {
    key: scope,
    storeId: 'feed:stream',
    seed,
    fetch: cursor =>
      hikariRequest('/api/v3/feed', {
        query: { limit: FEED_PAGE_SIZE, scope, ...(cursor ? { cursor } : {}) },
      }),
    emptyText: translate(HOME_EMPTY_TEXT[scope]),
    guard: auth ? () => auth.isAuthenticated : undefined,
  }
}

export function topicStoreId(id: number): string {
  return `feed:relation:topic:${id}`
}

export function sectionStoreId(id: number): string {
  return `feed:relation:section:${id}`
}

export function topicFeedSource(id: number, seed: () => FeedResponse | undefined): FeedSource {
  return {
    key: 'main',
    storeId: topicStoreId(id),
    seed,
    fetch: cursor =>
      hikariRequest('/api/v3/topics/{id}/feed', {
        path: { id },
        query: { limit: FEED_PAGE_SIZE, ...(cursor ? { cursor } : {}) },
      }),
    emptyText: translate('feed.empty.topic'),
  }
}

export function sectionFeedSource(id: number, seed: () => FeedResponse | undefined): FeedSource {
  return {
    key: 'main',
    storeId: sectionStoreId(id),
    seed,
    fetch: cursor =>
      hikariRequest('/api/v3/sections/{id}/feed', {
        path: { id },
        query: { limit: FEED_PAGE_SIZE, ...(cursor ? { cursor } : {}) },
      }),
    emptyText: translate('feed.empty.section'),
  }
}

export function spaceStoreId(userId: number): string {
  return `feed:space:${userId}`
}

export function spaceFeedSource(
  userId: number,
  isSelf: boolean,
  seed: () => FeedResponse | undefined,
): FeedSource {
  return {
    key: 'main',
    storeId: spaceStoreId(userId),
    seed,
    fetch: cursor =>
      hikariRequest('/api/v3/user/{id}/feed', {
        path: { id: userId },
        query: { limit: FEED_PAGE_SIZE, ...(cursor ? { cursor } : {}) },
      }),
    emptyText: translate(isSelf ? 'space.feed.empty.self' : 'space.feed.empty.other'),
    singleAuthor: true,
  }
}
