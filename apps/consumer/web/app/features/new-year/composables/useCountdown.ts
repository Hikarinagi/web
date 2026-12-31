import { msToNewYear } from '../calendar'
import { siteNow } from '../clock'
import { setOffFireworks } from '../confetti'

const NOTICE_MS = 16_000
const COUNT_FROM = 10
const RECHECK_MS = 6 * 60 * 60_000

export function useCountdown(hooks: {
  visible: () => boolean
  onNotice: () => void
  onNewYear: (year: number) => void
}) {
  const remaining = ref<number | null>(null)
  const year = ref(0)
  const seconds = computed(() => (hooks.visible() ? remaining.value : null))
  let timer: ReturnType<typeof setTimeout> | null = null

  function wait() {
    const left = msToNewYear(siteNow())
    if (left > NOTICE_MS) {
      timer = setTimeout(wait, Math.min(left - NOTICE_MS, RECHECK_MS))
      return
    }
    year.value = siteNow().getFullYear() + 1
    if (hooks.visible()) hooks.onNotice()
    tick(Date.now() + left)
  }

  function tick(target: number) {
    const left = target - Date.now()
    if (left <= 0) {
      remaining.value = null
      if (hooks.visible() && !document.hidden) {
        hooks.onNewYear(year.value)
        void setOffFireworks()
      }
      timer = setTimeout(wait, RECHECK_MS)
      return
    }
    const next = Math.ceil(left / 1000)
    remaining.value = next <= COUNT_FROM ? next : null
    timer = setTimeout(tick, left % 1000 || 1000, target)
  }

  onMounted(wait)
  onBeforeUnmount(() => {
    if (timer) clearTimeout(timer)
  })

  return { seconds, year }
}
