import { describe, expect, it } from 'vitest'
import type { BackendEntryHistory } from '../../../app/features/entry/contract'
import { historyDays } from '../../../app/features/entry/history'

type Row = BackendEntryHistory['items'][number]

const row = (id: number, at: string, batch: number, task: string | null = null) =>
  ({
    id,
    created_at: at,
    batch: {
      id: batch,
      imported: false,
      reverted_at: null,
      task: task ? { id: 1, name: task } : null,
    },
  }) as unknown as Row

describe('historyDays', () => {
  it('groups the edits of a day by the batch they were made in, named by the task of a bot batch', () => {
    const days = historyDays([
      row(5, '2026-12-04T13:00:00+08:00', 9, '补全条目'),
      row(4, '2026-12-04T12:00:00+08:00', 9, '补全条目'),
      row(3, '2026-12-04T11:00:00+08:00', 8),
      row(2, '2026-12-03T11:00:00+08:00', 8),
    ])
    expect(
      days.map(day => day.batches.map(batch => [batch.label, batch.rows.map(item => item.id)])),
    ).toEqual([
      [
        ['补全条目', [5, 4]],
        [null, [3]],
      ],
      [[null, [2]]],
    ])
  })
})
