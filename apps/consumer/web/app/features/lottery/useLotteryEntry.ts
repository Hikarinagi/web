import { toast } from '@hina-ui/vue'
import { HIKARI_BIZ_CODE } from '@hikarinagi/shared'
import { isApiError, showApiErrorToast } from '~/utils/api/error'
import { claimAction } from './claim'
import { exclusionReason } from './labels'
import type { BackendLottery, BackendLotteryWinnerGroup } from './lottery'

export function useLotteryEntry(source: () => BackendLottery) {
  const state = shallowRef(source())
  let started = 0
  let settled = 0
  watch(source, next => {
    settled = started
    state.value = next
  })

  const organizerId = state.value.organizer.id
  const condition = state.value.conditions.find(item => item.kind === 'FOLLOW')
  const organizer = condition ? useFollow(organizerId, condition.met === true) : null

  const lottery = computed<BackendLottery>(() => {
    const value = state.value
    if (!organizer || value.organizer.id !== organizerId) return value
    return {
      ...value,
      conditions: value.conditions.map(item =>
        item.kind === 'FOLLOW' && item.met !== null
          ? { ...item, met: organizer.following.value }
          : item,
      ),
    }
  })

  const open = ref(false)
  const opening = ref(false)
  const claimOpen = ref(false)
  const flagged = ref(false)
  const joining = ref(false)
  const winners = shallowRef<BackendLotteryWinnerGroup[]>([])
  const followPending = computed(() => organizer?.pending.value ?? false)
  const joinable = computed(
    () =>
      lottery.value.phase === 'OPEN' &&
      !lottery.value.viewer.joined &&
      !lottery.value.viewer.ineligible,
  )
  const ineligible = computed(() => {
    const value = lottery.value.viewer.ineligible
    if (!value || value === 'STAFF') return ''
    return translate('lottery.ineligible', { reason: exclusionReason(lottery.value, value) })
  })
  const result = computed(() => lottery.value.viewer.result)
  const prize = computed(() =>
    result.value?.kind === 'WON'
      ? (lottery.value.prizes.find(item => item.id === result.value?.prize_id) ?? null)
      : null,
  )
  const action = computed(() =>
    prize.value && result.value
      ? claimAction(prize.value.kind, result.value.status, result.value.claim_by)
      : null,
  )

  async function refresh() {
    const seq = ++started
    const next = await hikariRequest('/api/v3/lotteries/{id}', { path: { id: state.value.id } })
    if (seq <= settled) return
    settled = seq
    state.value = next
  }

  async function show() {
    if (opening.value) return
    if (lottery.value.phase === 'ANNOUNCED') {
      opening.value = true
      try {
        winners.value = await hikariRequest('/api/v3/lotteries/{id}/winners', {
          path: { id: state.value.id },
        })
      } catch {
        return
      } finally {
        opening.value = false
      }
    }
    open.value = true
  }

  async function join() {
    if (joining.value) return
    joining.value = true
    const id = state.value.id
    try {
      const next = await hikariRequest('/api/v3/lotteries/{id}/entries', {
        method: 'POST',
        path: { id },
        toast: false,
      })
      if (state.value.id === id) {
        settled = started
        state.value = next
      }
      toast.success(translate('lottery.joinedToast'))
    } catch (error) {
      if (isApiError(error) && error.code === HIKARI_BIZ_CODE.LOTTERY_CONDITION_UNMET) {
        flagged.value = true
        await refresh().catch(() => undefined)
        open.value = true
      } else if (isApiError(error)) {
        showApiErrorToast(error)
      }
    } finally {
      joining.value = false
    }
  }

  function follow() {
    if (organizer && !organizer.following.value) organizer.toggle()
  }

  return {
    lottery,
    ineligible,
    joinable,
    result,
    prize,
    action,
    winners,
    open,
    opening,
    claimOpen,
    flagged,
    joining,
    followPending,
    refresh,
    show,
    join,
    follow,
  }
}
