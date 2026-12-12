import type { ApiData } from '@hikarinagi/api-contract/v3'
import { getCookie, getRequestHeader, type H3Event } from 'h3'
import { PROMO_PREVIEW_HEADER, PROMO_PREVIEW_PATTERN } from '#shared/utils/promo-preview'
import { VISITOR_COOKIE, VISITOR_PATTERN } from '#shared/utils/visitor'
import { fetchBackendData } from '../../utils/backend-api'

type Placement = ApiData<'/api/v3/promotions/placements', 'get'>[number]

export function promoPreview(event: H3Event): string | undefined {
  const token = getRequestHeader(event, PROMO_PREVIEW_HEADER)
  return token && PROMO_PREVIEW_PATTERN.test(token) ? token : undefined
}

export async function loadPlacements<TSlot extends Placement['slot']>(
  event: H3Event,
  slots: TSlot[],
): Promise<Record<TSlot, Placement>> {
  const visitor = getCookie(event, VISITOR_COOKIE)
  const preview = promoPreview(event)
  const placements = await fetchBackendData(event, '/api/v3/promotions/placements', {
    query: {
      slots,
      ...(visitor && VISITOR_PATTERN.test(visitor) ? { visitor } : {}),
      ...(preview ? { preview } : {}),
    },
  }).catch((): Placement[] => [])
  const found = new Map(placements.map(placement => [placement.slot, placement]))
  return Object.fromEntries(
    slots.map(slot => [slot, found.get(slot) ?? { slot, token: null, fills: [] }]),
  ) as Record<TSlot, Placement>
}
