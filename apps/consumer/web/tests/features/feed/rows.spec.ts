import { describe, expect, it } from 'vitest'
import {
  clusterFeed,
  feedRows,
  visibleFeedItems,
  type BackendFeedItem,
  type FeedRow,
  type FeedStatusItem,
} from '../../../app/features/feed/feed'
import { feedGroupSummary } from '../../../app/features/feed/labels'

type StatusType = 'galgame_status' | 'light_novel_status' | 'manga_status'

function work(id: number, nsfw = false) {
  return {
    id,
    title: `w${id}`,
    work_type: 'GALGAME',
    producer: null,
    year: null,
    cover: null,
    nsfw,
  }
}

function batch(
  id: number,
  authorId: number | null,
  works: { id: number; status?: string; nsfw?: boolean }[],
  type: StatusType = 'galgame_status',
  count = works.length,
): BackendFeedItem {
  const entries = works.map(entry => ({
    status: entry.status ?? 'COMPLETED',
    time_to_finish_minutes: 0,
    work_ref: work(entry.id, entry.nsfw),
  }))
  return {
    type,
    id,
    sort_time: new Date(id).toISOString(),
    author: authorId == null ? null : { id: authorId, name: `u${authorId}`, avatar: null },
    status: entries[0]!.status,
    time_to_finish_minutes: 0,
    work_ref: entries[0]!.work_ref,
    count,
    statuses: [...new Set(entries.map(entry => entry.status))],
    works: entries,
  } as unknown as BackendFeedItem
}

function post(id: number, authorId: number): BackendFeedItem {
  return {
    type: 'post',
    id,
    sort_time: new Date(id).toISOString(),
    author: { id: authorId, name: `u${authorId}`, avatar: null },
  } as unknown as BackendFeedItem
}

const groupOf = (row: FeedRow) => (row as { kind: 'group'; group: FeedStatusItem }).group

describe('feedRows', () => {
  it('shows a batch of two or more works as one group', () => {
    const rows = feedRows([batch(1, 7, [{ id: 10 }, { id: 11 }])])
    expect(rows.map(row => row.kind)).toEqual(['group'])
    expect(groupOf(rows[0]!).works.map(entry => entry.work_ref.id)).toEqual([10, 11])
  })

  it('shows a batch of one work as a plain status item', () => {
    const rows = feedRows([batch(1, 7, [{ id: 10 }])])
    expect(rows.map(row => row.kind)).toEqual(['item'])
  })

  it('groups by the batch the server sent, not by neighbouring rows', () => {
    const rows = feedRows([
      batch(1, 7, [{ id: 10 }]),
      batch(2, 7, [{ id: 11 }]),
      batch(3, 7, [{ id: 12 }, { id: 13 }], 'manga_status'),
      post(4, 7),
    ])
    expect(rows.map(row => row.kind)).toEqual(['item', 'item', 'group', 'item'])
  })
})

describe('visibleFeedItems', () => {
  const blocks = (nsfw: boolean) => nsfw

  it('drops the blocked works of a batch and leads with the first one left', () => {
    const [item] = visibleFeedItems(
      [
        batch(1, 7, [
          { id: 10, status: 'PLAN', nsfw: true },
          { id: 11, status: 'GOING' },
        ]),
      ],
      blocks,
    ) as FeedStatusItem[]
    expect(item!.works.map(entry => entry.work_ref.id)).toEqual([11])
    expect(item!.work_ref.id).toBe(11)
    expect(item!.status).toBe('GOING')
  })

  it('drops a batch whose works are all blocked', () => {
    expect(visibleFeedItems([batch(1, 7, [{ id: 10, nsfw: true }])], blocks)).toEqual([])
  })

  it('keeps other items unless the item itself is blocked', () => {
    expect(visibleFeedItems([post(1, 7)], blocks)).toHaveLength(1)
  })
})

describe('clusterFeed', () => {
  const row = (item: BackendFeedItem): FeedRow => ({ kind: 'item', item })

  it('groups consecutive same-author rows into one cluster', () => {
    const clusters = clusterFeed([row(post(1, 7)), row(post(2, 7)), row(post(3, 7))])
    expect(clusters).toHaveLength(1)
    expect(clusters[0]!.rows).toHaveLength(3)
    expect(clusters[0]!.author?.id).toBe(7)
  })

  it('splits into a new cluster when the author changes', () => {
    const clusters = clusterFeed([row(post(1, 7)), row(post(2, 8)), row(post(3, 8))])
    expect(clusters.map(c => c.rows.length)).toEqual([1, 2])
    expect(clusters.map(c => c.author?.id)).toEqual([7, 8])
  })

  it('keeps a group and a following same-author item in one cluster', () => {
    const clusters = clusterFeed(feedRows([batch(1, 7, [{ id: 10 }, { id: 11 }]), post(4, 7)]))
    expect(clusters).toHaveLength(1)
    expect(clusters[0]!.rows.map(r => r.kind)).toEqual(['group', 'item'])
  })

  it('keeps one cluster per row where every row has the same author', () => {
    const clusters = clusterFeed([row(post(1, 7)), row(post(2, 7))], false)
    expect(clusters.map(c => c.rows.length)).toEqual([1, 1])
    expect(new Set(clusters.map(c => c.key)).size).toBe(2)
  })

  it('never clusters null-author rows together', () => {
    const clusters = clusterFeed([
      row(batch(1, null, [{ id: 10 }])),
      row(batch(2, null, [{ id: 11 }])),
    ])
    expect(clusters).toHaveLength(2)
  })
})

describe('feedGroupSummary', () => {
  it('uses the status verb and the full batch count when every work shares a status', () => {
    const group = batch(1, 7, [{ id: 10 }, { id: 11 }], 'galgame_status', 30) as FeedStatusItem
    expect(feedGroupSummary(group)).toBe('通关 30 部作品')
  })

  it('uses the manga status verb for a manga batch', () => {
    const group = batch(
      1,
      7,
      [{ id: 10 }, { id: 11 }, { id: 12 }],
      'manga_status',
    ) as FeedStatusItem
    expect(feedGroupSummary(group)).toBe('看完 3 部作品')
  })

  it('falls back to a neutral summary on mixed statuses', () => {
    const group = batch(1, 7, [
      { id: 10, status: 'COMPLETED' },
      { id: 11, status: 'GOING' },
      { id: 12, status: 'PLAN' },
    ]) as FeedStatusItem
    expect(feedGroupSummary(group)).toBe('更新了 3 部作品的状态')
  })
})
