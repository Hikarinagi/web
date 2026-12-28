import type { BookshelfShelfKey } from '~/features/space/space'
import { hearsUpdates } from './requests'
import type { useShelf } from './useShelf'

export function useJoin(options: {
  kind: BookshelfShelfKey
  id: number
  shelf: ReturnType<typeof useShelf>
}) {
  const { kind, id, shelf } = options
  const muted = useLocalStorage<number[]>(`hikari:shelf-muted:${kind}`, [])
  const before = shelf.added.value
  const joined = ref(false)
  const asked = ref(false)
  const notified = ref<boolean>()
  const wanted = computed(
    () =>
      asked.value && !before && (joined.value || (!shelf.added.value && !muted.value.includes(id))),
  )
  const offer = computed(() => wanted.value && notified.value !== undefined)

  if (import.meta.client) {
    watch(
      wanted,
      async value => {
        if (!value || notified.value !== undefined) return
        notified.value = await hearsUpdates(kind).catch(() => false)
      },
      { immediate: true },
    )
  }

  async function join() {
    await shelf.add({ quiet: true })
    joined.value = shelf.added.value
  }

  async function undo() {
    await shelf.remove({ quiet: true })
    joined.value = shelf.added.value
  }

  function mute() {
    muted.value = [...muted.value.filter(item => item !== id), id].slice(-200)
  }

  function close() {
    if (joined.value) asked.value = false
    else mute()
  }

  return { offer, joined, asked, notified, join, undo, mute, close }
}

export type ShelfJoin = ReturnType<typeof useJoin>
