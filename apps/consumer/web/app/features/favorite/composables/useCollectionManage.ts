import type { ApiData } from '@hikarinagi/api-contract/v3'
import type { SpaceCollectionCard } from '~/features/space/space'

type SavedCollection = ApiData<'/api/v3/favorite-collections/{collection_id}', 'get'>

export function useCollectionManage(initial: SpaceCollectionCard[]) {
  const collections = ref<SpaceCollectionCard[]>([...initial])
  const dialogOpen = ref(false)
  const editing = ref<SpaceCollectionCard | null>(null)
  const removingId = ref<number | null>(null)
  const { confirm } = useHikariConfirm()

  function openCreate() {
    editing.value = null
    dialogOpen.value = true
  }

  function openEdit(collection: SpaceCollectionCard) {
    editing.value = collection
    dialogOpen.value = true
  }

  function onSaved(saved: SavedCollection, isNew: boolean) {
    if (isNew) {
      collections.value = [...collections.value, { ...saved, item_count: 0, cover_previews: [] }]
      return
    }
    collections.value = collections.value.map(collection =>
      collection.id === saved.id
        ? {
            ...collection,
            name: saved.name,
            description: saved.description,
            is_private: saved.is_private,
          }
        : collection,
    )
  }

  async function performRemove(collection: SpaceCollectionCard) {
    if (removingId.value) return
    removingId.value = collection.id
    try {
      await hikariRequest<'/api/v3/favorite-collections/{collection_id}', 'delete'>(
        '/api/v3/favorite-collections/{collection_id}',
        { method: 'DELETE', path: { collection_id: collection.id } },
      )
      collections.value = collections.value.filter(item => item.id !== collection.id)
    } finally {
      removingId.value = null
    }
  }

  function confirmRemove(collection: SpaceCollectionCard) {
    confirm({
      title: translate('favorite.remove.title'),
      description: translate('favorite.remove.description', {
        name: collection.name,
        count: collection.item_count,
      }),
      confirmText: translate('common.delete'),
      cancelText: translate('common.cancel'),
      tone: 'danger',
      onConfirm: () => performRemove(collection),
    })
  }

  return { collections, dialogOpen, editing, openCreate, openEdit, onSaved, confirmRemove }
}
