import type { CheckInStatus } from './checkin'
import { nextReward } from './reward'

const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const

export function weekDays(status: CheckInStatus) {
  const next = status.earning === 'OPEN' ? nextReward(status) : null
  const today = status.week.findIndex(day => day.is_today)
  const rewarded = next ? today + next.left - (status.checked_in_today ? 0 : 1) : -1

  return status.week.map((day, index) => ({
    ...day,
    weekday: WEEKDAYS[index]!,
    day: Number(day.date.slice(8)),
    reward: next && index === rewarded ? { days: next.days, bonus: next.bonus } : null,
  }))
}

export function signedRuns(week: CheckInStatus['week']) {
  const runs: { start: number; length: number }[] = []
  week.forEach((day, index) => {
    if (!day.checked_in) return
    const last = runs.at(-1)
    if (last && last.start + last.length === index) last.length += 1
    else runs.push({ start: index, length: 1 })
  })
  return runs
}
