import { defineBreadcrumb } from '@unhead/schema-org/vue'
import { SEO_TITLE_MAX_LENGTH } from '~/utils/seo'
import type { translate } from '~/utils/i18n'

interface RateStats {
  average: number | null
  rated_count: number
}

export function ratingNode(stats: RateStats | null | undefined) {
  if (!stats || stats.average == null || stats.rated_count <= 0) return undefined
  return {
    '@type': 'AggregateRating',
    ratingValue: Number(stats.average.toFixed(2)),
    ratingCount: stats.rated_count,
    bestRating: 10,
    worstRating: 1,
  }
}

export function workTitle(
  t: typeof translate,
  name: string,
  others: (string | null | undefined)[],
  suffix: string,
) {
  const extra = [...new Set(others)].filter(
    (other): other is string => Boolean(other) && other !== name,
  )
  while (extra.length) {
    const title = t('seo.title.named', {
      name,
      others: extra.join(t('common.listSeparator')),
      suffix,
    })
    if (Array.from(title).length <= SEO_TITLE_MAX_LENGTH) return title
    extra.pop()
  }
  return t('seo.title.plain', { name, suffix })
}

export function breadcrumbNode(items: { name: string; item: string }[]) {
  return defineBreadcrumb({ itemListElement: items })
}
