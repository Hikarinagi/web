import type { DeveloperGuideCollectionItem } from '@nuxt/content'

export type GuideNavItem = Pick<
  DeveloperGuideCollectionItem,
  'section' | 'title' | 'path' | 'description'
>

const localePrefix = (locale: string) => `/${locale.toLowerCase()}`

export function useGuideNav() {
  const { locale } = useLocaleText()
  return useAsyncData(
    () => `developer-guide-nav-${locale.value}`,
    async (): Promise<GuideNavItem[]> => {
      const prefix = localePrefix(locale.value)
      const items = await queryCollection('developerGuide')
        .where('path', 'LIKE', `${prefix}/%`)
        .order('order', 'ASC')
        .select('section', 'title', 'path', 'description')
        .all()
      return items.map(item => ({ ...item, path: item.path.slice(prefix.length) }))
    },
  )
}

export function useGuideDoc(path: string) {
  const { locale } = useLocaleText()
  return useAsyncData(
    () => `developer-guide-${locale.value}-${path}`,
    () =>
      queryCollection('developerGuide')
        .path(`${localePrefix(locale.value)}${path}`)
        .first(),
  )
}
