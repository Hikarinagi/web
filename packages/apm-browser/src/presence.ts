export const EVENT_PRESENCE = 'presence'
export const ATTR_PRESENCE = 'hikari.presence'
export const PRESENCE_INTERVAL_MS = 30_000
export const PRESENCE_IDLE_MS = 5 * 60_000

export type PresenceState = 'active' | 'away'

const INPUT_EVENTS = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'scroll', 'touchstart']
const INPUT_OPTIONS: AddEventListenerOptions = { capture: true, passive: true }

export function watchPresence(now: () => number, beat: (state: PresenceState) => void): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return () => {}
  if (typeof navigator !== 'undefined' && navigator.webdriver === true) return () => {}
  let timer: ReturnType<typeof setInterval> | null = null
  let idle = false
  let lastInput = now()
  const visible = () => document.visibilityState === 'visible'
  const start = () => {
    idle = false
    timer = setInterval(tick, PRESENCE_INTERVAL_MS)
    beat('active')
  }
  const stop = () => {
    if (timer !== null) clearInterval(timer)
    timer = null
  }
  const hide = () => {
    if (timer === null) return
    stop()
    beat('away')
  }
  const tick = () => {
    if (!visible()) return hide()
    if (now() - lastInput <= PRESENCE_IDLE_MS) return beat('active')
    stop()
    idle = true
    beat('away')
  }
  const sync = () => {
    if (!visible()) return hide()
    lastInput = now()
    if (timer === null) start()
  }
  const onInput = () => {
    lastInput = now()
    if (idle && visible()) start()
  }
  window.addEventListener('visibilitychange', sync, true)
  window.addEventListener('pageshow', sync, true)
  window.addEventListener('pagehide', hide, true)
  for (const type of INPUT_EVENTS) window.addEventListener(type, onInput, INPUT_OPTIONS)
  sync()
  return () => {
    window.removeEventListener('visibilitychange', sync, true)
    window.removeEventListener('pageshow', sync, true)
    window.removeEventListener('pagehide', hide, true)
    for (const type of INPUT_EVENTS) window.removeEventListener(type, onInput, INPUT_OPTIONS)
    stop()
  }
}
