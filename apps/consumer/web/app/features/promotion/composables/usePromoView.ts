import type { MaybeComputedElementRef } from '@vueuse/core'
import { reportPromo } from '~/features/promotion/report'

const VIEW_MS = 1000

export function usePromoView(
  target: MaybeComputedElementRef,
  token: MaybeRefOrGetter<string | null | undefined | (string | null | undefined)[]>,
  options: { large?: boolean; active?: MaybeRefOrGetter<boolean>; edge?: 'top' | 'bottom' } = {},
) {
  if (import.meta.server) return
  const ratio = options.large ? 0.3 : 0.5
  const rendered = ref(false)
  const inView = ref(false)
  const visibility = useDocumentVisibility()
  const tokens = computed(() => [toValue(token)].flat().filter(value => value != null))
  const shown = computed(() => (toValue(options.active) ?? true) && rendered.value)
  const element = computed<HTMLElement | null>(() => {
    const node: Node | null | undefined = unrefElement(target)
    if (node instanceof HTMLElement) return node
    const next = node instanceof CharacterData ? node.nextElementSibling : null
    return next instanceof HTMLElement ? next : null
  })

  useResizeObserver(element, entries => {
    const box = entries.at(-1)?.contentRect
    rendered.value = Boolean(box && box.width > 0 && (options.edge || box.height > 0))
  })

  useIntersectionObserver(
    element,
    entries => {
      const entry = entries.at(-1)
      if (!options.edge) {
        inView.value = (entry?.intersectionRatio ?? 0) >= ratio
        return
      }
      const line = entry?.boundingClientRect[options.edge] ?? Number.NaN
      const root = entry?.rootBounds
      inView.value = Boolean(
        entry?.isIntersecting && root && line >= root.top && line <= root.bottom,
      )
    },
    { threshold: options.edge ? [0, 1] : [ratio] },
  )

  watch(
    [tokens, shown],
    ([current, on]) => {
      if (on) for (const value of current) reportPromo(value, 'IMPRESSION')
    },
    { immediate: true },
  )

  watch(
    [tokens, () => shown.value && inView.value && visibility.value === 'visible'],
    ([current, on], _, onCleanup) => {
      if (!current.length || !on) return
      const timer = setTimeout(() => {
        for (const value of current) reportPromo(value, 'VIEWABLE')
      }, VIEW_MS)
      onCleanup(() => clearTimeout(timer))
    },
    { immediate: true },
  )
}
