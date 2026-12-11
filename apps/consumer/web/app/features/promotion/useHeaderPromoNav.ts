import { visitorId } from '~/features/recommend/session'

export function useHeaderPromoNav() {
  const visitor = import.meta.client ? visitorId() : undefined
  const preview = usePromoPreview()
  const { data } = useHikariApiData('/api/v3/promotions/placements', {
    key: 'promo-nav',
    query: {
      slots: ['NAV'],
      ...(visitor ? { visitor } : {}),
      ...(preview.value ? { preview: preview.value } : {}),
    },
    server: false,
    lazy: true,
    toast: false,
  })
  const fills = computed(() => data.value?.[0]?.fills ?? [])
  const route = useRoute()
  const previewed = computed(() => Boolean(preview.value) && route.query.promo_slot === 'NAV')
  return { fills, previewed }
}
