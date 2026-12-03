export function useDeferredMount() {
  const ready = ref(false)
  const loading = ref(false)
  let timer: ReturnType<typeof setTimeout> | undefined
  let run = 0
  const frame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()))

  async function start(active: boolean, delay: number) {
    const current = ++run
    clearTimeout(timer)
    ready.value = false
    loading.value = active
    if (!active) return
    await new Promise(resolve => (timer = setTimeout(resolve, delay)))
    await frame()
    await frame()
    if (current !== run) return
    ready.value = true
    await nextTick()
    await frame()
    if (current === run) loading.value = false
  }

  onBeforeUnmount(() => {
    run++
    clearTimeout(timer)
  })

  return { ready, loading, start }
}
