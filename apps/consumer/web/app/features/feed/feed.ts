import type { ApiData, ApiQuery } from '@hikarinagi/api-contract/v3'
import { ratePath, volumeRatePath } from '~/features/rate/permalink'

export const FEED_PAGE_SIZE = 20
export type FeedResponse = ApiData<'/api/v3/feed', 'get'>
export type FeedScope = NonNullable<ApiQuery<'/api/v3/feed', 'get'>['scope']>
export type BackendFeedItem = FeedResponse['items'][number]
export type FeedItemByType<T extends BackendFeedItem['type']> = Extract<
  BackendFeedItem,
  { type: T }
>
export type FeedWorkRef = FeedItemByType<'galgame_rate'>['work_ref']
export type FeedHotComment = NonNullable<FeedItemByType<'post'>['hot_comment']>

export type FeedStatusItem =
  | FeedItemByType<'galgame_status'>
  | FeedItemByType<'light_novel_status'>
  | FeedItemByType<'manga_status'>

export type FeedRow =
  { kind: 'item'; item: BackendFeedItem } | { kind: 'group'; group: FeedStatusItem }

export type FeedAuthor = BackendFeedItem['author']

export interface FeedCluster {
  key: string
  author: FeedAuthor
  rows: FeedRow[]
}

export function feedItemPath(item: BackendFeedItem): string | null {
  switch (item.type) {
    case 'post':
      return `/posts/${item.id}`
    case 'article':
      return `/articles/${item.id}`
    case 'galgame_rate':
    case 'light_novel_rate':
    case 'manga_rate':
      return ratePath(item.work_ref.work_type, item.work_ref.id, item.id)
    case 'light_novel_volume_rate':
      return volumeRatePath(item.volume_ref.id, item.id)
    case 'galgame_status':
    case 'light_novel_status':
    case 'manga_status':
      return null
  }
}

export function splitWorkChips<T>(works: readonly T[]) {
  if (works.length <= 5) return { shown: works, rest: 0 }
  return { shown: works.slice(0, 4), rest: works.length - 4 }
}

export function feedItemBlocksNsfw(item: BackendFeedItem): boolean {
  switch (item.type) {
    case 'galgame_rate':
    case 'light_novel_rate':
    case 'manga_rate':
    case 'galgame_status':
    case 'light_novel_status':
    case 'manga_status':
    case 'light_novel_volume_rate':
      return item.work_ref.nsfw
    case 'article':
      return item.is_review && item.review_work?.nsfw === true
    case 'post':
      return false
  }
}

export function isFeedStatusItem(item: BackendFeedItem): item is FeedStatusItem {
  return (
    item.type === 'galgame_status' ||
    item.type === 'light_novel_status' ||
    item.type === 'manga_status'
  )
}

export function visibleFeedItems(
  items: BackendFeedItem[],
  blocks: (nsfw: boolean) => boolean,
): BackendFeedItem[] {
  return items.flatMap((item): BackendFeedItem[] => {
    if (!isFeedStatusItem(item)) return blocks(feedItemBlocksNsfw(item)) ? [] : [item]
    const works = item.works.filter(work => !blocks(work.work_ref.nsfw))
    const [latest] = works
    if (!latest) return []
    return [{ ...item, works, status: latest.status, work_ref: latest.work_ref }]
  })
}

export function feedRows(items: BackendFeedItem[]): FeedRow[] {
  return items.map(item =>
    isFeedStatusItem(item) && item.count > 1
      ? { kind: 'group', group: item }
      : { kind: 'item', item },
  )
}

function rowAuthor(row: FeedRow): FeedAuthor {
  return row.kind === 'group' ? row.group.author : row.item.author
}

export function rowId(row: FeedRow): string {
  return row.kind === 'group'
    ? `group:${row.group.type}:${row.group.id}`
    : `${row.item.type}:${row.item.id}`
}

export function clusterFeed(rows: FeedRow[], merge = true): FeedCluster[] {
  const clusters: FeedCluster[] = []
  for (const row of rows) {
    const author = rowAuthor(row)
    const last = clusters[clusters.length - 1]
    if (merge && last && author && author.id != null && last.author?.id === author.id) {
      last.rows.push(row)
    } else {
      clusters.push({ key: `cluster:${rowId(row)}`, author, rows: [row] })
    }
  }
  return clusters
}
