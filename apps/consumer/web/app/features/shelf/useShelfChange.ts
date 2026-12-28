import { toast } from '@hina-ui/vue'
import { outdateRecent } from './recent'
import { addToShelf, removeFromHistory, removeFromShelf } from './requests'
import { announceShelf } from './useShelf'
import type { ShelfWork } from './work'

export function useShelfChange(work: () => ShelfWork, changed: () => void) {
  const auth = useAuthStore()
  const pending = ref(false)

  async function run(change: () => Promise<unknown>) {
    if (pending.value) return
    pending.value = true
    try {
      await change()
      outdateRecent(work().kind)
      changed()
    } catch {
      /* empty */
    } finally {
      pending.value = false
    }
  }

  const add = () =>
    run(async () => {
      const mark = await addToShelf(work().kind, work().id)
      announceShelf(work().kind, mark.status === 'PLAN', auth.user?.id)
    })
  const remove = () =>
    run(async () => {
      await removeFromShelf(work().kind, work().id)
      toast.success(translate('shelf.removed'), { description: translate('shelf.removedHint') })
    })
  const forget = () =>
    run(async () => {
      await removeFromHistory(work().kind, work().id)
      toast.success(translate('space.bookshelf.forgotten'))
    })

  return { pending, add, remove, forget }
}
