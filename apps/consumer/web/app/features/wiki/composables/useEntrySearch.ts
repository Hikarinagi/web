import type { MaybeRefOrGetter } from 'vue'
import type { WikiSearchItem } from '~/features/wiki/entries'

type SearchType = WikiSearchItem['type']

export function useEntrySearch(
  keyword: () => string,
  types: MaybeRefOrGetter<SearchType[]>,
  options: { immediate?: boolean } = {},
) {
  const found = shallowRef<WikiSearchItem[]>([])
  const loading = ref(false)
  let sequence = 0

  watch(
    keyword,
    value => {
      if (value.trim()) loading.value = true
    },
    { immediate: options.immediate },
  )

  watchDebounced(
    keyword,
    async value => {
      const seq = ++sequence
      const q = value.trim()
      if (!q) {
        found.value = []
        loading.value = false
        return
      }
      loading.value = true
      try {
        const items = await hikariRequest('/api/v3/wiki/entries', {
          query: { q: q.slice(0, 100), types: toValue(types) },
          toast: false,
        })
        if (seq === sequence) found.value = items
      } catch {
        if (seq === sequence) found.value = []
      } finally {
        if (seq === sequence) loading.value = false
      }
    },
    { debounce: 250, immediate: options.immediate },
  )

  return { found, loading }
}
