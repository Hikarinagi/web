import {
  enforcementBff,
  readEnforcementQuery,
  type EnforcementResultsState,
} from '~/features/space/enforcements'

export function useEnforcements<TData extends { state: EnforcementResultsState }>(initial: TData) {
  const route = useRoute()
  const nuxtApp = useNuxtApp()

  const pendingState = shallowRef<EnforcementResultsState>(readEnforcementQuery(route.query))
  const request = computed(() => enforcementBff(pendingState.value))
  const { data, error, execute } = useHikariApiData<TData>(request, {
    key: 'setting-enforcements',
    immediate: false,
    watch: false,
  })

  const displayed = shallowRef<TData>(initial)
  const state = shallowRef<EnforcementResultsState>(pendingState.value)
  const pending = ref(false)
  let requestSeq = 0

  async function commit(next: EnforcementResultsState) {
    const seq = ++requestSeq
    pendingState.value = next
    pending.value = true
    await nuxtApp.callHook('page:loading:start')
    try {
      await execute()
      if (seq !== requestSeq || error.value || !data.value) return
      displayed.value = data.value
      state.value = next
    } catch {
    } finally {
      if (seq === requestSeq) pending.value = false
      await nuxtApp.callHook('page:loading:end')
    }
  }

  function reload() {
    void commit(state.value)
  }

  watch(
    () => route.fullPath,
    () => {
      const next = readEnforcementQuery(route.query)
      if (enforcementBff(next) === enforcementBff(state.value)) return
      void commit(next)
    },
  )

  onMounted(() => {
    if (enforcementBff(state.value) !== enforcementBff(initial.state)) void commit(state.value)
  })

  return { displayed, pending, reload }
}
