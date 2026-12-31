import { HIGHLIGHT_COLORS } from '~/features/light-novel-reader/highlights'
import { getEntries } from '~/features/mascot/config'

const FIREWORK_COUNT = 6
const FIREWORK_GAP_MS = 450

async function loadConfetti() {
  const { default: confetti } = await import('canvas-confetti')
  const colors = [
    ...getEntries().map(entry => entry.accent),
    ...HIGHLIGHT_COLORS.map(color => color.swatch),
  ]
  return (options: Parameters<typeof confetti>[0]) =>
    void confetti({ colors, disableForReducedMotion: true, ...options })
}

export async function popConfetti() {
  const fire = await loadConfetti()
  fire({ particleCount: 80, angle: 60, spread: 60, startVelocity: 60, origin: { x: 0, y: 1 } })
  fire({ particleCount: 80, angle: 120, spread: 60, startVelocity: 60, origin: { x: 1, y: 1 } })
}

export async function setOffFireworks() {
  const fire = await loadConfetti()
  void popConfetti()
  for (let index = 0; index < FIREWORK_COUNT; index += 1) {
    setTimeout(
      () =>
        fire({
          particleCount: 70,
          spread: 360,
          startVelocity: 26,
          gravity: 0.6,
          ticks: 90,
          scalar: 0.9,
          origin: { x: 0.15 + Math.random() * 0.7, y: 0.15 + Math.random() * 0.25 },
        }),
      (index + 1) * FIREWORK_GAP_MS,
    )
  }
}
