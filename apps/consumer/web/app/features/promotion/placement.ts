import type { ApiData } from '@hikarinagi/api-contract/v3'

export type PromoFill = ApiData<'/api/v3/promotions/placements', 'get'>[number]['fills'][number]

export function fillAt(
  index: number,
  fills: readonly PromoFill[],
  every: number,
): PromoFill | null {
  if (!fills.length || index <= 0 || index % every !== 0) return null
  return fills[(index / every - 1) % fills.length] ?? null
}
