import type { ApiRequestBody } from '@hikarinagi/api-contract/v3'
import { visitorId } from '~/features/recommend/session'

type PromoEvent = ApiRequestBody<'/api/v3/promotions/events', 'post'>['events'][number]

const BATCH = 20
const DELAY_MS = 1000

const sent = new Set<string>()
const closed = reactive(new Set<number>())
let queue: PromoEvent[] = []
let timer: ReturnType<typeof setTimeout> | undefined
let watching = false

export function flushPromo() {
  clearTimeout(timer)
  timer = undefined
  while (queue.length) {
    const events = queue.slice(0, BATCH)
    queue = queue.slice(BATCH)
    void hikariRequest('/api/v3/promotions/events', {
      method: 'post',
      body: { events, visitor: visitorId() },
      toast: false,
      keepalive: true,
    }).catch(() => undefined)
  }
}

export function reportPromo(token: string, type: PromoEvent['type'], now = false) {
  if (import.meta.server || sent.has(`${type}:${token}`)) return
  sent.add(`${type}:${token}`)
  queue.push({ token, type })
  if (!watching) {
    watching = true
    effectScope(true).run(() =>
      useEventListener(document, 'visibilitychange', () => {
        if (document.visibilityState === 'hidden') flushPromo()
      }),
    )
  }
  if (now) flushPromo()
  else timer ??= setTimeout(flushPromo, DELAY_MS)
}

export function closePromo(token: string, creative: number) {
  closed.add(creative)
  reportPromo(token, 'DISMISS', true)
}

export function isPromoClosed(creative: number) {
  return closed.has(creative)
}
