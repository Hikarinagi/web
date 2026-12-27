import { useScroll } from '@vueuse/core'

const HEAD_SLACK = 24
const SCROLL_IDLE = 300

export function useActiveSection(ids: MaybeRefOrGetter<string[]>) {
  const active = ref(toValue(ids)[0] ?? '')
  let target: string | null = null

  function read() {
    if (target) return
    const heads = toValue(ids).flatMap(id => document.getElementById(id) ?? [])
    const passed = heads.filter(
      head =>
        head.getBoundingClientRect().top <=
        (parseFloat(getComputedStyle(head).scrollMarginTop) || 0) + HEAD_SLACK,
    )
    const root = document.documentElement
    const ended = root.scrollTop > 0 && root.scrollTop + root.clientHeight >= root.scrollHeight - 1
    active.value = (ended ? heads : passed).at(-1)?.id ?? heads[0]?.id ?? ''
  }

  function release() {
    target = null
  }

  useScroll(() => (import.meta.client ? window : null), {
    idle: SCROLL_IDLE,
    onScroll: read,
    onStop: release,
  })
  useEventListener(['wheel', 'touchmove', 'pointerdown', 'keydown'], release, { passive: true })
  onMounted(read)
  watch(() => toValue(ids), read, { flush: 'post' })

  function go(id: string) {
    const head = document.getElementById(id)
    if (!head) return
    target = id
    active.value = id
    head.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return { active, go }
}
