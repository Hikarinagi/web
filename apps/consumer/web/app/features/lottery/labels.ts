import type { components } from '@hikarinagi/api-contract/v3'
import type { BackendLottery, BackendLotteryPrize } from './lottery'

export function lotteryHome(lottery: Pick<BackendLottery, 'post_id' | 'article_id'>) {
  if (lottery.post_id) {
    return { href: `/posts/${lottery.post_id}`, noun: translate('lottery.home.post') }
  }
  if (lottery.article_id) {
    return { href: `/articles/${lottery.article_id}`, noun: translate('lottery.home.article') }
  }
  return null
}

export function conditionLabel(
  lottery: BackendLottery,
  kind: components['schemas']['LotteryConditionKind'],
): string {
  if (kind === 'PRESET') return lottery.preset_label ?? ''
  return translate(`lottery.condition.${kind}`, { home: lotteryHome(lottery)?.noun ?? '' })
}

export function prizeSummary(prizes: BackendLotteryPrize[]): string {
  const lead = prizes[0]
  if (!lead) return ''
  const total = prizes.reduce((sum, item) => sum + item.quantity, 0)
  return total > lead.quantity
    ? translate('lottery.prize.summary', { name: lead.name, total })
    : translate('lottery.prize.summaryOne', { name: lead.name, quantity: lead.quantity })
}

export function exclusionReason(
  lottery: BackendLottery,
  exclusion: components['schemas']['LotteryExclusion'],
): string {
  return translate(`lottery.exclusion.${exclusion}`, {
    days: lottery.min_account_days,
    preset: lottery.preset_label,
    home: lotteryHome(lottery)?.noun ?? '',
  })
}
