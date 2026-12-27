import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  FRESH_MS,
  outdateRecent,
  prepareRecent,
  readRecent,
  WAIT_MS,
} from '../../../app/features/shelf/recent'
import { emitAuthChange } from '../../../app/utils/auth-cleanup'

const page = (title: string) => ({ items: [{ title }], meta: { total_items: 1 } })
const request = vi.fn()

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('hikariRequest', request)
  localStorage.clear()
  request.mockReset()
})

afterEach(() => {
  emitAuthChange()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('shelf/recent', () => {
  it('keeps what it fetched for the reader who asked and for nobody else', async () => {
    request.mockResolvedValue(page('兩人巴士'))
    await prepareRecent('manga', 1)
    expect(request).toHaveBeenCalledWith('/api/v3/reader/me/manga/reading', {
      query: { page: 1, page_size: 3, status: 'reading' },
      toast: false,
    })
    expect(readRecent('manga', 1)?.page.items).toHaveLength(1)
    expect(readRecent('manga', 2)).toBeNull()
    expect(readRecent('novel', 1)).toBeNull()
  })

  it('asks again only after a minute, and shows the last answer meanwhile', async () => {
    request.mockResolvedValue(page('兩人巴士'))
    await prepareRecent('manga', 1)
    await prepareRecent('manga', 1)
    expect(request).toHaveBeenCalledTimes(1)

    vi.advanceTimersByTime(FRESH_MS + 1)
    request.mockReturnValue(new Promise(() => {}))
    await prepareRecent('manga', 1)
    expect(request).toHaveBeenCalledTimes(2)
    expect(readRecent('manga', 1)?.page.items).toHaveLength(1)
  })

  it('only fills a gap when told to, however old the answer is', async () => {
    request.mockResolvedValue(page('兩人巴士'))
    await prepareRecent('manga', 1, true)
    vi.advanceTimersByTime(FRESH_MS * 10)
    await prepareRecent('manga', 1, true)
    expect(request).toHaveBeenCalledTimes(1)
  })

  it('waits for a new answer after reading, but not for longer than the limit', async () => {
    request.mockResolvedValue(page('兩人巴士'))
    await prepareRecent('manga', 1)
    outdateRecent('manga')
    await vi.advanceTimersByTimeAsync(1)

    let done = false
    request.mockReturnValue(new Promise(() => {}))
    void prepareRecent('manga', 1).then(() => {
      done = true
    })
    await vi.advanceTimersByTimeAsync(WAIT_MS - 1)
    expect(done).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    expect(done).toBe(true)
  })

  it('forgets the shelf when the account changes', async () => {
    request.mockResolvedValue(page('兩人巴士'))
    await prepareRecent('novel', 1)
    emitAuthChange()
    expect(readRecent('novel', 1)).toBeNull()
  })

  it('drops an answer that arrives after the account has changed', async () => {
    let answer = (_: unknown) => {}
    request.mockReturnValue(
      new Promise(done => {
        answer = done
      }),
    )
    const waiting = prepareRecent('manga', 1)
    emitAuthChange()
    answer(page('兩人巴士'))
    await waiting
    expect(readRecent('manga', 1)).toBeNull()
  })
})
