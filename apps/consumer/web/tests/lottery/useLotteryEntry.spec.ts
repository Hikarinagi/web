import { HIKARI_BIZ_CODE } from '@hikarinagi/shared'
import { effectScope, ref, shallowRef, type EffectScope } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { BackendLottery, BackendLotteryWinnerGroup } from '~/features/lottery/lottery'
import { useLotteryEntry } from '~/features/lottery/useLotteryEntry'
import { HikariApiError } from '~/utils/api/error'

const showApiErrorToast = vi.hoisted(() => vi.fn())
vi.mock('~/utils/api/error', async importOriginal => ({
  ...(await importOriginal<typeof import('~/utils/api/error')>()),
  showApiErrorToast,
}))
vi.mock('@hina-ui/vue', () => ({ toast: { success: vi.fn() } }))

const base: BackendLottery = {
  id: 1,
  title: '新年抽奖',
  phase: 'OPEN',
  organizer: {
    id: 2,
    name: 'host',
    nickname: null,
    avatar: null,
    equipped_badges: [],
    equipped_frame: null,
    role: 'USER',
  },
  post_id: 3,
  article_id: null,
  cancelled_at: null,
  cancel_reason: null,
  published_at: '2026-11-01T00:00:00.000Z',
  starts_at: '2026-11-01T00:00:00.000Z',
  draws_at: '2026-11-20T12:00:00.000Z',
  announce_by: '2026-11-21T12:00:00.000Z',
  announce_hours: 24,
  claim_days: 7,
  standby_count: 0,
  refill: false,
  min_account_days: 30,
  contact: 'host@example.com',
  participant_count: 10,
  beacon: null,
  prizes: [],
  conditions: [{ kind: 'FOLLOW', met: false }],
  preset_label: null,
  viewer: { joined: false, ineligible: null, result: null },
}

const joined = (id = 1): BackendLottery => ({
  ...base,
  id,
  participant_count: 11,
  viewer: { joined: true, ineligible: null, result: null },
})

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (error: unknown) => void
  const promise = new Promise<T>((done, fail) => {
    resolve = done
    reject = fail
  })
  return { promise, resolve, reject }
}

const request = vi.fn()
const following = ref(false)
const toggle = vi.fn(() => (following.value = true))
let scope: EffectScope

function entryOf(source: () => BackendLottery) {
  scope = effectScope()
  return scope.run(() => useLotteryEntry(source))!
}

const unmet = () =>
  new HikariApiError({
    status: 409,
    code: HIKARI_BIZ_CODE.LOTTERY_CONDITION_UNMET,
    message: '未满足参与条件',
  })

beforeEach(() => {
  request.mockReset()
  showApiErrorToast.mockReset()
  toggle.mockClear()
  following.value = false
  vi.stubGlobal('hikariRequest', request)
  vi.stubGlobal('useFollow', () => ({ following, pending: ref(false), toggle }))
})

afterEach(() => {
  scope.stop()
  vi.unstubAllGlobals()
})

describe('useLotteryEntry', () => {
  it('keeps a successful join when an older refresh resolves after it', async () => {
    const stale = deferred<BackendLottery>()
    request.mockImplementation(async (url: string) =>
      url.endsWith('/entries') ? joined() : stale.promise,
    )
    const entry = entryOf(() => base)

    const refreshing = entry.refresh()
    await entry.join()
    stale.resolve(base)
    await refreshing

    expect(entry.lottery.value.viewer.joined).toBe(true)
  })

  it('drops a refresh that was in flight when a different lottery came in', async () => {
    const stale = deferred<BackendLottery>()
    request.mockReturnValue(stale.promise)
    const source = shallowRef(base)
    const entry = entryOf(() => source.value)

    const refreshing = entry.refresh()
    source.value = { ...base, id: 9, title: '另一场抽奖' }
    await nextTick()
    stale.resolve(base)
    await refreshing

    expect(entry.lottery.value.id).toBe(9)
  })

  it('opens the details with the unmet conditions marked when a join is refused for them', async () => {
    request.mockImplementation(async (url: string) => {
      if (url.endsWith('/entries')) throw unmet()
      return base
    })
    const entry = entryOf(() => base)

    await entry.join()

    expect(entry.open.value).toBe(true)
    expect(entry.flagged.value).toBe(true)
    expect(showApiErrorToast).not.toHaveBeenCalled()
  })

  it('opens the details straight away while the lottery has no winners to show', async () => {
    const entry = entryOf(() => base)

    await entry.show()

    expect(entry.open.value).toBe(true)
    expect(request).not.toHaveBeenCalled()
  })

  it('loads the winners of an announced lottery before opening its details', async () => {
    const pending = deferred<BackendLotteryWinnerGroup[]>()
    request.mockReturnValue(pending.promise)
    const entry = entryOf(() => ({ ...base, phase: 'ANNOUNCED' }))

    const showing = entry.show()
    expect(entry.opening.value).toBe(true)
    expect(entry.open.value).toBe(false)
    await entry.show()
    expect(request).toHaveBeenCalledOnce()

    pending.resolve([])
    await showing

    expect(request.mock.calls[0]?.[0]).toBe('/api/v3/lotteries/{id}/winners')
    expect(entry.opening.value).toBe(false)
    expect(entry.open.value).toBe(true)
  })

  it('keeps the details closed when the winners cannot be loaded', async () => {
    request.mockRejectedValue(new Error('offline'))
    const entry = entryOf(() => ({ ...base, phase: 'ANNOUNCED' }))

    await entry.show()

    expect(entry.open.value).toBe(false)
    expect(entry.opening.value).toBe(false)
  })

  it('leaves any other join failure to the shared error notice', async () => {
    const error = new HikariApiError({
      status: 409,
      code: HIKARI_BIZ_CODE.LOTTERY_NOT_OPEN,
      message: '抽奖未开放',
    })
    request.mockRejectedValue(error)
    const entry = entryOf(() => base)

    await entry.join()

    expect(showApiErrorToast).toHaveBeenCalledWith(error)
    expect(entry.open.value).toBe(false)
  })

  it('reads the follow condition from the shared follow state', () => {
    const entry = entryOf(() => base)
    expect(entry.lottery.value.conditions[0]?.met).toBe(false)

    entry.follow()

    expect(toggle).toHaveBeenCalledOnce()
    expect(entry.lottery.value.conditions[0]?.met).toBe(true)
    expect(request).not.toHaveBeenCalled()
  })
})
