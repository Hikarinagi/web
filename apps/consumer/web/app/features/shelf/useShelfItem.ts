import type { BookshelfShelfKey } from '~/features/space/space'
import { mangaEntry, novelEntry } from './entry'
import { readRecent } from './recent'

export function useShelfItem(kind: BookshelfShelfKey) {
  const auth = useAuthStore()
  const route = useRoute()
  const { loginTo } = useAuthReturn()
  const { t } = useLocaleText()

  const user = auth.user?.id
  const novels = user && kind === 'novel' ? readRecent('novel', user)?.page : undefined
  const mangas = user && kind === 'manga' ? readRecent('manga', user)?.page : undefined
  const entries = [
    ...(novels?.items.map(novelEntry) ?? []),
    ...(mangas?.items.map(mangaEntry) ?? []),
  ]
  const total = (novels ?? mangas)?.meta.total_items
  const to = computed(() => (user ? `/space/${user}?tab=bookshelf&shelf=${kind}` : loginTo.value))
  const active = computed(
    () =>
      route.path === `/space/${user}` &&
      route.query.tab === 'bookshelf' &&
      route.query.shelf === kind,
  )
  const note = !user
    ? t('layout.nav.shelf.guest')
    : total
      ? t(`layout.nav.shelf.going.${kind}`, { count: total })
      : total === 0
        ? t(`layout.nav.shelf.empty.${kind}`)
        : ''

  return { to, active, note, entries }
}
