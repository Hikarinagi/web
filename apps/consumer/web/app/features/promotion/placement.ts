import type { ApiData } from '@hikarinagi/api-contract/v3'

export type PromoPlacement = ApiData<'/api/v3/promotions/placements', 'get'>[number]

export type PromoFill = PromoPlacement['fills'][number]

export function fillAt(
  index: number,
  fills: readonly PromoFill[],
  every: number,
): PromoFill | null {
  if (!fills.length || index <= 0 || index % every !== 0) return null
  return fills[(index / every - 1) % fills.length] ?? null
}

export function mergeFrames<T, A>(
  items: readonly T[],
  ads: readonly A[],
  frames: readonly number[],
) {
  const merged: (T | A)[] = [...items]
  ads.forEach((ad, index) => {
    const frame = frames[index]
    const at = frame === undefined ? merged.length : frame - 1
    merged.splice(Math.min(at, merged.length), 0, ad)
  })
  return merged
}
