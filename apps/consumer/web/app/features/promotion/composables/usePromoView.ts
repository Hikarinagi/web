import type { MaybeComputedElementRef } from '@vueuse/core'
import { reportPromo } from '~/features/promotion/report'

const VIEW_MS = 1000

export function usePromoView(
  target: MaybeComputedElementRef,
  token: MaybeRefOrGetter<string | null | undefined>,
  options: { large?: boolean; active?: MaybeRefOrGetter<boolean> } = {},
) {
  if (import.meta.server) return
  const ratio = options.large ? 0.3 : 0.5
  const rendered = ref(false)
  const inView = ref(false)
  const visibility = useDocumentVisibility()
  const shown = computed(() => (toValue(options.active) ?? true) && rendered.value)
  const element = computed<HTMLElement | null>(() => {
    const node: Node | null | undefined = unrefElement(target)
    if (node instanceof HTMLElement) return node
    const next = node instanceof CharacterData ? node.nextElementSibling : null
    return next instanceof HTMLElement ? next : null
  })

  useResizeObserver(element, entries => {
    const box = entries.at(-1)?.contentRect
    rendered.value = Boolean(box && box.width > 0 && box.height > 0)
  })

  useIntersectionObserver(
    element,
    entries => {
      inView.value = (entries.at(-1)?.intersectionRatio ?? 0) >= ratio
    },
    { threshold: [ratio] },
  )

  watch(
    [() => toValue(token), shown],
    ([current, on]) => {
      if (current && on) reportPromo(current, 'IMPRESSION')
    },
    { immediate: true },
  )

  watch(
    [() => toValue(token), () => shown.value && inView.value && visibility.value === 'visible'],
    ([current, on], _, onCleanup) => {
      if (!current || !on) return
      const timer = setTimeout(() => reportPromo(current, 'VIEWABLE'), VIEW_MS)
      onCleanup(() => clearTimeout(timer))
    },
    { immediate: true },
  )
}
