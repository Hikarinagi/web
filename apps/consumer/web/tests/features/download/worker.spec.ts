import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import type { StartCommand, WorkerCommand, WorkerEvent } from '~/features/download/engine/types'
import { zipLayout } from '~/features/download/engine/zip'

vi.mock('~/features/download/engine/state', () => ({
  loadRun: vi.fn(async () => null),
  saveRun: vi.fn(async () => undefined),
  deleteRun: vi.fn(async () => undefined),
  listRuns: vi.fn(async () => []),
}))

const page = new TextEncoder().encode('page-content')
vi.mock('~/features/download/engine/fetcher', async () => ({
  ...(await vi.importActual<typeof import('~/features/download/engine/fetcher')>(
    '~/features/download/engine/fetcher',
  )),
  fetchEntry: vi.fn(async () => page),
}))

const events: WorkerEvent[] = []

function send(command: WorkerCommand) {
  self.onmessage!({ data: command } as MessageEvent<WorkerCommand>)
}

async function until(type: WorkerEvent['type']) {
  while (!events.some(event => event.type === type)) {
    await new Promise(resolve => setTimeout(resolve, 0))
  }
  return events.find(event => event.type === type)!
}

function start(taskId: number): StartCommand {
  const entries = [1, 2].map(id => ({
    kind: 'page' as const,
    name: `000${id}.jpg`,
    bytes: page.byteLength,
    page_id: id,
    chapter_id: 7,
    mime_type: 'image/jpeg',
    data: null,
    index: null,
  }))
  const layout = zipLayout(entries.map(entry => ({ name: entry.name, size: entry.bytes })))
  return {
    type: 'start',
    taskId,
    title: '漫画',
    sink: 'stream',
    directory: null,
    stamp: { time: 0, date: 0x21 },
    manifest: {
      task_id: taskId,
      kind: 'MANGA',
      series_id: 9,
      format: 'CBZ',
      expires_at: new Date(Date.now() + 3600_000).toISOString(),
      parallel_connections: 2,
      files: [{ index: 0, name: '漫画.cbz', bytes: layout.totalSize, container: 'zip', entries }],
    },
  }
}

describe('download worker', () => {
  beforeAll(async () => {
    vi.spyOn(self, 'postMessage').mockImplementation(message => {
      const event = message as WorkerEvent
      events.push(event)
      if (event.type === 'file-open') send({ type: 'opened', taskId: event.taskId, file: 0 })
    })
    await import('~/features/download/engine/worker')
  })

  afterEach(() => {
    events.length = 0
  })

  it('finishes a streamed file only after the page confirms the browser has all of it', async () => {
    send(start(1))
    await until('file-close')
    for (const event of events) {
      if (event.type === 'file-chunk') {
        send({ type: 'ack', taskId: 1, file: event.file, seq: event.seq })
      }
    }
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(events.some(event => event.type === 'done')).toBe(false)
    send({ type: 'closed', taskId: 1, file: 0 })
    await until('done')
  })

  it('stops a streamed download the page can no longer save instead of waiting forever', async () => {
    send(start(2))
    await until('file-close')
    send({ type: 'cancel', taskId: 2 })
    expect(await until('file-abort')).toMatchObject({ taskId: 2, file: 0 })
    expect(events.some(event => event.type === 'done' || event.type === 'error')).toBe(false)
  })
})
