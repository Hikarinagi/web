import { ref, watch } from 'vue'
import type { ApiData } from '@hikarinagi/api-contract/v3'
import downloadCardUrl from '~/assets/images/novel-download-card.webp'
import { usePurchaseDialog } from '~/features/purchase/usePurchaseDialog'

type DownloadCards = ApiData<'/api/v3/user/me/download/cards', 'get'>

export function useDownloadCard(
  status: () => DownloadCards | null,
  onPurchased: (cards: DownloadCards) => void | Promise<void>,
) {
  const dialog = usePurchaseDialog()
  const purchasing = ref(false)

  watch(
    () => dialog.state.open,
    visible => {
      if (!visible) purchasing.value = false
    },
  )

  function purchase(quantity = 1) {
    const cards = status()
    if (!cards || purchasing.value) return
    purchasing.value = true
    dialog.open({
      title: translate('download.card.purchase'),
      name: translate('common.downloadCard'),
      description: translate('download.card.description'),
      details: [
        translate('download.card.held', { count: cards.available }),
        translate('download.card.purchased', { count: cards.purchased }),
        translate('common.permanent'),
      ],
      image: { src: downloadCardUrl },
      price: cards.price,
      quantity,
      maxQuantity: 10000,
      balance: cards.points,
      onConfirm: async count => {
        const result = await hikariRequest('/api/v3/user/me/download/cards', {
          method: 'POST',
          body: { quantity: count },
        })
        await onPurchased(result)
      },
    })
  }

  return { purchasing, purchase }
}
