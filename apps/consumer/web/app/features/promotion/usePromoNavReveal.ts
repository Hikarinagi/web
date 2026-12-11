import { breakpointsTailwind } from '@vueuse/core'
import type { Ref } from 'vue'

export function usePromoNavReveal(open: Ref<boolean>) {
  const preview = usePromoPreview()
  const route = useRoute()
  const mounted = useMounted()
  const narrow = useBreakpoints(breakpointsTailwind).smaller('lg')
  whenever(
    () =>
      mounted.value && Boolean(preview.value) && route.query.promo_slot === 'NAV' && narrow.value,
    () => {
      open.value = true
    },
  )
}
