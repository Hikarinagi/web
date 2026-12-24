import { toast } from '@hina-ui/vue'

export type FollowedKind = 'person' | 'producer'

export function useEntityFollow(kind: FollowedKind, id: number, initial: () => boolean) {
  const following = useState(`follow:${kind}:${id}`, initial)
  const pending = ref(false)
  const confirmOpen = ref(false)

  watch(initial, value => {
    following.value = value
  })

  async function apply(next: boolean, name: string) {
    pending.value = true
    try {
      const options = { method: next ? 'PUT' : 'DELETE', path: { id } } as const
      const state = await (kind === 'person'
        ? hikariRequest('/api/v3/people/{id}/follow', options)
        : hikariRequest('/api/v3/producers/{id}/follow', options))
      following.value = state.following
      if (state.following) {
        toast.success(translate('entity.follow.done', { name }), {
          description: translate('entity.follow.hint'),
        })
      }
    } catch {
      /* empty */
    } finally {
      pending.value = false
    }
  }

  return { following, pending, confirmOpen, apply }
}
