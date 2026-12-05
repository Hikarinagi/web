import type { ApiData } from '@hikarinagi/api-contract/v3'
import { toast } from '@hina-ui/vue'
import aiCreditsUrl from '~/assets/images/ai-credits.webp'
import { usePurchaseDialog } from '~/features/purchase/usePurchaseDialog'

export type BackendAiCredits = ApiData<'/api/v3/user/me/ai-credits', 'get'>

export const AI_CREDITS_IMAGE = { src: aiCreditsUrl }

export function aiCreditsItem(credits: BackendAiCredits) {
  return {
    name: translate('items.aiCredits.name'),
    description: translate('items.aiCredits.description'),
    image: AI_CREDITS_IMAGE,
    price: credits.pack_price,
    unit: { size: credits.pack_credits, label: translate('items.aiCredits.unit') },
    details: [
      translate('items.aiCredits.held', { count: credits.balance }),
      translate('common.permanent'),
    ],
  }
}

export function useAiCredits() {
  const credits = ref<BackendAiCredits | null>(null)
  const dialog = usePurchaseDialog()

  async function load() {
    credits.value = await hikariRequest('/api/v3/user/me/ai-credits', { toast: false }).catch(
      () => null,
    )
  }

  function purchase(onPurchased?: (next: BackendAiCredits) => unknown) {
    const current = credits.value
    if (!current) return
    dialog.open({
      ...aiCreditsItem(current),
      title: translate('items.aiCredits.purchase', { name: translate('items.aiCredits.name') }),
      balance: current.points,
      maxQuantity: Math.min(Math.floor(current.points / current.pack_price), 100_000),
      onConfirm: async quantity => {
        credits.value = await hikariRequest('/api/v3/user/me/ai-credits', {
          method: 'POST',
          body: { quantity },
        })
        toast.success(
          translate('items.aiCredits.added', { name: translate('items.aiCredits.name') }),
        )
        await onPurchased?.(credits.value)
      },
    })
  }

  return { credits, load, purchase }
}
