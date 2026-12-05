import makeUpCardUrl from '~/assets/images/make-up-card.webp'
import type { CheckInStatus } from '~/features/checkin/checkin'

export const MAKE_UP_CARD_IMAGE = { src: makeUpCardUrl }

export function makeUpCardItem(card: CheckInStatus['make_up']['card'], windowDays: number) {
  return {
    name: translate('items.makeUpCard.name'),
    description: translate('items.makeUpCard.description', { days: windowDays }),
    image: MAKE_UP_CARD_IMAGE,
    price: card.next_price,
    details: [
      translate('items.makeUpCard.held', { count: card.available }),
      translate('common.purchasedThisMonth', {
        purchased: card.purchased,
        limit: card.purchase_limit,
      }),
      translate('items.makeUpCard.validity', { days: card.valid_days }),
    ],
  }
}
