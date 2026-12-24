import type { CheckInStatus } from './checkin'

export function nextReward(status: Pick<CheckInStatus, 'streak' | 'config'>) {
  const next = status.config.milestones
    .filter(item => item.bonus > 0 && item.days > status.streak)
    .sort((a, b) => a.days - b.days)[0]
  return next ? { days: next.days, bonus: next.bonus, left: next.days - status.streak } : null
}

export function rewardHint(status: CheckInStatus) {
  if (status.earning === 'PAUSED') return translate('checkin.card.paused')
  if (status.earning === 'NEW_ACCOUNT') {
    return translate('checkin.card.newAccount', { days: status.earning_after_days ?? 0 })
  }
  const next = nextReward(status)
  if (next?.left === 1 && !status.checked_in_today) {
    return translate('checkin.card.today', { bonus: next.bonus })
  }
  if (next && !status.streak) {
    return translate('checkin.card.reward', { days: next.days, bonus: next.bonus })
  }
  return next
    ? translate('checkin.card.next', { days: next.left, bonus: next.bonus })
    : translate('checkin.card.daily', {
        min: status.config.daily_point_min,
        max: status.config.daily_point_max,
      })
}
