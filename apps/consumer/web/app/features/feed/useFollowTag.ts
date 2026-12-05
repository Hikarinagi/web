export function useFollowTag(kind: 'topic' | 'section', id: number, initial: boolean) {
  const following = useState(`follow:${kind}:${id}`, () => initial)
  const pending = ref(false)
  const { confirm } = useHikariConfirm()

  async function apply(next: boolean) {
    pending.value = true
    try {
      if (kind === 'topic') {
        await hikariRequest('/api/v3/topics/{id}/follow', {
          method: next ? 'PUT' : 'DELETE',
          path: { id },
        })
      } else {
        await hikariRequest('/api/v3/sections/{id}/follow', {
          method: next ? 'PUT' : 'DELETE',
          path: { id },
        })
      }
      following.value = next
    } catch {
      return
    } finally {
      pending.value = false
    }
  }

  function toggle() {
    if (pending.value) return
    if (!following.value) {
      void apply(true)
      return
    }
    confirm({
      title: translate('common.unfollow'),
      description: translate('feed.unfollow.description', {
        kind: translate(kind === 'topic' ? 'common.kind.topic' : 'common.kind.section'),
      }),
      confirmText: translate('common.unfollow'),
      cancelText: translate('common.thinkAgain'),
      onConfirm: () => apply(false),
    })
  }

  return { following, pending, toggle }
}
