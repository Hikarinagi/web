export async function useHistoryPage<TData>(kind: string, id: number) {
  const route = useRoute()
  const page = ref(Number(route.query.page) || 1)
  watch(
    () => route.query.page,
    raw => {
      const next = Number(Array.isArray(raw) ? raw[0] : raw) || 1
      if (page.value !== next) page.value = next
    },
  )
  const { data, pending } = await useHikariApiData<TData>(
    () => `/api/pages/history/${kind}/${id}?page=${page.value}` as const,
    { fatal: true },
  )
  return { data, page, pending }
}
