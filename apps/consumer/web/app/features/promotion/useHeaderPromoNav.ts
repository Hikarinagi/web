import { knownVisitor } from '~/features/recommend/session'

export function useHeaderPromoNav() {
  const visitor = import.meta.client ? knownVisitor() : undefined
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
  const token = computed(() => data.value?.[0]?.token ?? null)
  return { fills, token }
}
