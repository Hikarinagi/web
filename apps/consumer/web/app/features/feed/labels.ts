import type { BackendFeedItem, FeedGroup } from './feed'

export function feedTypeLabel(item: BackendFeedItem): string {
  switch (item.type) {
    case 'post':
      return translate(item.cover_count > 0 ? 'common.kind.post' : 'common.kind.shortPost')
    case 'article':
      return translate(item.is_review ? 'common.kind.review' : 'common.kind.article')
    case 'galgame_rate':
    case 'light_novel_rate':
    case 'manga_rate':
      return translate('common.rate.title')
    case 'galgame_status':
    case 'light_novel_status':
    case 'manga_status':
      return translate('feed.type.status')
    case 'light_novel_volume_rate':
      return translate('common.rate.volume')
  }
}

export function statusVerb(type: BackendFeedItem['type'], status: string): string {
  const family =
    type === 'light_novel_status' ? 'lightNovel' : type === 'manga_status' ? 'manga' : 'galgame'
  return (
    tryTranslate(`feed.statusVerb.${family}.${status}`) ?? translate('feed.statusVerb.fallback')
  )
}

export function finishHours(minutes: number): string | null {
  if (!minutes || minutes <= 0) return null
  return translate('common.hours', { hours: Math.round(minutes / 60) })
}

export function feedGroupSummary(group: FeedGroup): string {
  const n = group.items.length
  const first = group.items[0]!
  const allSame = group.items.every(item => item.status === first.status)
  if (allSame)
    return translate('feed.groupSummary.same', {
      verb: statusVerb(group.type, first.status),
      count: n,
    })
  return translate('feed.groupSummary.mixed', { count: n })
}
