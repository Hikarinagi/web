import { PROMO_PREVIEW_PATTERN } from '#shared/utils/promo-preview'

export function usePromoPreview() {
  return useState<string | null>('promo-preview', () => {
    const token = useRoute().query.promo_preview
    return typeof token === 'string' && PROMO_PREVIEW_PATTERN.test(token) ? token : null
  })
}
