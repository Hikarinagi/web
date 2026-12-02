import type { components } from '@hikarinagi/api-contract/v3'

export function claimAction(
  kind: components['schemas']['LotteryPrizeKind'],
  status: components['schemas']['LotteryWinnerStatus'] | null,
  claimBy: string | null,
  now = Date.now(),
): 'code' | 'fill' | 'edit' | null {
  if (kind === 'CODE' && status === 'DONE') return 'code'
  if (!claimBy || Date.parse(claimBy) < now) return null
  if (kind === 'CODE' && status === 'PENDING') return 'code'
  if (kind !== 'ACCOUNT') return null
  if (status === 'PENDING') return 'fill'
  if (status === 'SUBMITTED') return 'edit'
  return null
}
