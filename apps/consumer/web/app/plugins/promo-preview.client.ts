const WAIT_MS = 15_000
const STEP_MS = 300

export default defineNuxtPlugin({
  name: 'promo-preview',
  setup() {
    const slot = useRoute().query.promo_slot
    if (!usePromoPreview().value || typeof slot !== 'string' || !/^[A-Z_]+$/.test(slot)) return
    onNuxtReady(() => {
      const { pause } = useIntervalFn(() => {
        const target = document.querySelector(`[data-promo-slot="${slot}"]`)
        if (!target) return
        target.scrollIntoView({ block: 'center' })
        pause()
      }, STEP_MS)
      useTimeoutFn(pause, WAIT_MS)
    })
  },
})
