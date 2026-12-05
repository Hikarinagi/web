import type { ProducerPageData } from '~~/server/api/pages/producers/[id].get'
import { breadcrumbNode } from './shared'
import { zhText } from '~/utils/seo'
import type { translate } from '~/utils/i18n'

export function producerSeo(data: ProducerPageData, t: typeof translate) {
  const p = data.producer
  const name = p.name
  const g = data.stats.media.galgame
  const l = data.stats.media.light_novel
  const scope =
    g && l ? t('seo.galgameAndLightNovel') : g ? 'Galgame' : l ? t('common.kind.lightNovel') : ''
  const title = scope
    ? t('seo.producer.title', { name, scope })
    : t('seo.producer.titlePlain', { name })

  const works = [
    g ? t('seo.galgameCount', { count: g }) : '',
    l ? t('seo.lightNovelCount', { count: l }) : '',
  ]
    .filter(Boolean)
    .join(t('common.listSeparator'))
  const countryText = p.country ? t('seo.producer.country', { country: p.country }) : ''
  const worksText = works ? t('seo.producer.works', { works }) : t('seo.producer.worksPlain')
  const fallbackDesc = t('seo.producer.description', {
    name,
    country: countryText,
    works: worksText,
  })

  const org: Record<string, unknown> = { '@type': 'Organization', name }
  if (p.aliases?.length) org.alternateName = p.aliases
  if (p.website) org.url = p.website
  if (p.country) org.address = { '@type': 'PostalAddress', addressCountry: p.country }

  return {
    title,
    headerTitle: name,
    description: [zhText(p.trans_intro), zhText(p.intro), fallbackDesc],
    schema: [
      org,
      breadcrumbNode([
        { name: t('seo.home'), item: '/' },
        { name, item: `/producers/${p.id}` },
      ]),
    ],
  }
}
