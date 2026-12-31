import type { MascotFortuneWork } from '~~/server/api/mascot/fortune.get'
import { emitMascotEvent, onMascotEvent } from '~/features/mascot/bus'
import { siteNow } from '../clock'
import { drawFortune, readFortune, saveFortune, type Fortune } from '../fortune'

export function useFortune() {
  const open = ref(false)
  const fortune = shallowRef<Fortune | null>(null)
  let drawing = false

  async function draw() {
    if (drawing) return
    const today = siteNow()
    const saved = readFortune(today)
    if (saved) {
      fortune.value = saved
    } else {
      drawing = true
      try {
        fortune.value = drawFortune(
          await $fetch<MascotFortuneWork>('/api/mascot/fortune', { retry: 2 }),
          today,
        )
        saveFortune(fortune.value)
      } catch {
        emitMascotEvent('fortune:miss', {})
        return
      } finally {
        drawing = false
      }
    }
    open.value = true
    emitMascotEvent('fortune:reveal', { again: Boolean(saved) })
  }

  onScopeDispose(onMascotEvent('fortune:draw', () => void draw()))

  return { open, fortune }
}
