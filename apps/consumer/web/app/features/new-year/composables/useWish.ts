import { emitMascotEvent } from '~/features/mascot/bus'
import { isWish } from '../calendar'
import { siteNow } from '../clock'
import { popConfetti } from '../confetti'

export function useWish(query: () => string) {
  const { t } = useLocaleText()

  function answer(text: string) {
    const phrases = [
      t('newYear.wish.newYear'),
      t('newYear.wish.newYearDay'),
      t('newYear.wish.newYearEve'),
      'happynewyear',
    ]
    if (!isWish(text, siteNow(), phrases)) return
    void popConfetti()
    emitMascotEvent('newYear:wish', {})
  }

  onMounted(() => answer(query()))
  watch(query, answer)
}
