import type { MaybeComputedElementRef } from '@vueuse/core'

const RELEASE = 48

export function usePinned(edge: MaybeComputedElementRef, bar: MaybeComputedElementRef) {
  const pinned = ref(false)
  const { top } = useElementBounding(edge)

  watch(
    [top, () => unrefElement(bar)],
    ([value, el]) => {
      if (!(el instanceof HTMLElement)) return
      const line = el.offsetTop + el.offsetHeight
      pinned.value = value <= (pinned.value ? line + RELEASE : line)
    },
    { flush: 'post' },
  )

  return pinned
}
