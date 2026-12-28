import { toast } from '@hina-ui/vue'
import type { LightNovelRate } from '~/features/light-novel/rate'
import type { MangaRate } from '~/features/manga/rate'
import type { BookshelfShelfKey } from '~/features/space/space'
import { outdateRecent } from './recent'
import { addToShelf, removeFromShelf } from './requests'

export function announceShelf(kind: BookshelfShelfKey, planned: boolean, user?: number) {
  toast.success(translate('shelf.added'), {
    description: translate(`shelf.marked.${kind}.${planned ? 'PLAN' : 'GOING'}`),
    action: {
      label: translate('shelf.view'),
      onClick: () =>
        void navigateTo(
          `/space/${user}?tab=bookshelf&shelf=${kind}${planned ? '&view=plan' : ''}`,
          { open: { target: '_blank' } },
        ),
    },
  })
}

export function useShelf(options: {
  kind: BookshelfShelfKey
  id: number
  rate: Ref<MangaRate | null> | Ref<LightNovelRate | null>
  kept: () => boolean
  settle?: () => Promise<unknown> | undefined
}) {
  const { kind, id } = options
  const rate = options.rate as Ref<MangaRate | LightNovelRate | null>
  const auth = useAuthStore()
  const kept = useState(`shelf-kept:${kind}:${id}`, options.kept)
  const pending = ref(false)
  const status = computed(() => rate.value?.status ?? null)
  const added = computed(
    () =>
      status.value === 'PLAN' || status.value === 'GOING' || (kept.value && status.value === null),
  )

  async function mark(save: () => Promise<unknown>, quiet = false) {
    const before = added.value
    await save()
    if (status.value !== null) kept.value = false
    outdateRecent(kind)
    if (added.value && !before && !quiet) {
      announceShelf(kind, status.value === 'PLAN', auth.user?.id)
    }
  }

  async function add({ quiet = false } = {}) {
    if (pending.value) return
    pending.value = true
    try {
      await options.settle?.()
      await mark(async () => {
        rate.value = await addToShelf(kind, id)
      }, quiet)
    } catch {
      /* empty */
    } finally {
      pending.value = false
    }
  }

  async function remove({ quiet = false } = {}) {
    if (pending.value) return
    pending.value = true
    try {
      await removeFromShelf(kind, id)
      const current = rate.value
      rate.value =
        current && (current.rate != null || current.rate_content)
          ? { ...current, status: null }
          : null
      kept.value = false
      outdateRecent(kind)
      if (!quiet) {
        toast.success(translate('shelf.removed'), { description: translate('shelf.removedHint') })
      }
    } catch {
      /* empty */
    } finally {
      pending.value = false
    }
  }

  return { added, status, pending, add, remove, mark }
}
