import type { BackendFeedItem, FeedResponse } from './feed'
import type { FeedSource } from './sources'

interface FeedBucket {
  items: BackendFeedItem[]
  nextCursor: string | null
  loaded: boolean
}

function emptyBucket(): FeedBucket {
  return { items: [], nextCursor: null, loaded: false }
}

export function withoutSeen(current: BackendFeedItem[], incoming: BackendFeedItem[]) {
  const seen = new Set(current.map(item => `${item.type}:${item.id}`))
  return incoming.filter(item => {
    const key = `${item.type}:${item.id}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

function bucketFrom(res: FeedResponse): FeedBucket {
  return { items: [...res.items], nextCursor: res.meta.next_cursor, loaded: true }
}

export function useFeedStream(source: FeedSource) {
  const buckets = useState<Record<string, FeedBucket>>(source.storeId, () => ({}))
  const loadingMap = useState<Record<string, boolean>>(`${source.storeId}:loading`, () => ({}))

  function bucketFor(): FeedBucket {
    if (!buckets.value[source.key]) {
      const seeded = source.seed()
      buckets.value[source.key] = seeded ? bucketFrom(seeded) : emptyBucket()
    }
    return buckets.value[source.key]!
  }

  bucketFor()

  const bucket = computed(() => buckets.value[source.key] ?? emptyBucket())
  const items = computed(() => bucket.value.items)
  const nextCursor = computed(() => bucket.value.nextCursor)
  const loaded = computed(() => bucket.value.loaded)
  const loading = computed(() => !!loadingMap.value[source.key])

  async function ensure() {
    const b = bucketFor()
    if (b.loaded || loadingMap.value[source.key]) return
    if (import.meta.server) return
    loadingMap.value[source.key] = true
    try {
      const res = await source.fetch(null)
      b.items = res.items
      b.nextCursor = res.meta.next_cursor
      b.loaded = true
    } finally {
      loadingMap.value[source.key] = false
    }
  }

  async function loadMore() {
    const b = bucketFor()
    if (loadingMap.value[source.key] || !b.nextCursor) return
    loadingMap.value[source.key] = true
    try {
      const res = await source.fetch(b.nextCursor)
      b.items.push(...withoutSeen(b.items, res.items))
      b.nextCursor = res.meta.next_cursor
    } finally {
      loadingMap.value[source.key] = false
    }
  }

  async function refresh() {
    const b = bucketFor()
    if (loadingMap.value[source.key]) return false
    loadingMap.value[source.key] = true
    try {
      const res = await source.fetch(null)
      b.items = res.items
      b.nextCursor = res.meta.next_cursor
      b.loaded = true
      return true
    } finally {
      loadingMap.value[source.key] = false
    }
  }

  return { items, nextCursor, loading, loaded, ensure, loadMore, refresh }
}

export function useFeedRefreshSignal(storeId = 'feed:stream') {
  const signal = useState<Record<string, number>>(`${storeId}:refresh-signal`, () => ({}))
  return {
    signal,
    request: (key: string) => {
      signal.value[key] = (signal.value[key] ?? 0) + 1
    },
  }
}

export function useFeedReset(storeId = 'feed:stream') {
  const buckets = useState<Record<string, FeedBucket>>(storeId)
  return () => {
    if (!buckets.value) return
    for (const key of Object.keys(buckets.value)) buckets.value[key] = emptyBucket()
  }
}

export function usePrependFeed(storeId = 'feed:stream') {
  const buckets = useState<Record<string, FeedBucket>>(storeId)
  return (item: BackendFeedItem) => {
    if (!buckets.value) return
    for (const key of Object.keys(buckets.value)) {
      const b = buckets.value[key]!
      if (b.loaded) b.items = [item, ...b.items]
    }
  }
}
