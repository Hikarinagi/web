import type { NavPageData } from '~~/server/api/pages/nav.get'

export function useNavCards() {
  const { data, execute } = useHikariApiData<NavPageData>('/api/pages/nav', {
    key: 'nav-cards',
    server: false,
    immediate: false,
    toast: false,
  })
  const load = async () => {
    if (!data.value) await execute()
  }
  return { data, load }
}
