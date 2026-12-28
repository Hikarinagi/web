import { describe, expect, it } from 'vitest'
import { groupByTime } from '~/features/shelf/history'
import type { ShelfWork } from '~/features/shelf/work'

const { t } = useLocaleText()
const now = new Date(2026, 11, 27, 9, 30)

const read = (id: number, at: Date) => ({ id, at: at.toISOString() }) as ShelfWork

const shape = (works: ShelfWork[]) =>
  groupByTime(works, now, t).map(group => ({
    label: group.label,
    entries: group.entries.map(entry => `${entry.work.id} ${entry.time}`),
  }))

describe('reading history by day', () => {
  it('counts calendar days and gives the clock only for the last two', () => {
    expect(
      shape([
        read(1, new Date(2026, 11, 27, 0, 5)),
        read(2, new Date(2026, 11, 26, 23, 59)),
        read(3, new Date(2026, 11, 25, 12)),
      ]),
    ).toEqual([
      { label: '今天', entries: ['1 00:05'] },
      { label: '昨天', entries: ['2 23:59'] },
      { label: '本周', entries: ['3 12 月 25 日'] },
    ])
  })

  it('files anything a week old or more under its month', () => {
    expect(
      shape([
        read(1, new Date(2026, 11, 20)),
        read(2, new Date(2026, 11, 2)),
        read(3, new Date(2025, 11, 2)),
      ]),
    ).toEqual([
      { label: '2026 年 12 月', entries: ['1 12 月 20 日', '2 12 月 2 日'] },
      { label: '2025 年 12 月', entries: ['3 12 月 2 日'] },
    ])
  })

  it('has no groups without anything read', () => {
    expect(groupByTime([], now, t)).toEqual([])
  })
})
