import type { ProducerPageData } from '~~/server/api/pages/producers/[id].get'
import { breadcrumbNode } from './shared'
import { zhText } from '~/utils/seo'
import { translate } from '~/utils/i18n'

export function producerSeo(data: ProducerPageData) {
  const p = data.producer
  const name = p.name
  const g = data.stats.media.galgame
  const l = data.stats.media.light_novel
  const scope =
    g && l
      ? translate('seo.galgameAndLightNovel')
      : g
        ? 'Galgame'
        : l
          ? translate('common.kind.lightNovel')
          : ''
  const title = scope
    ? translate('seo.producer.title', { name, scope })
    : translate('seo.producer.titlePlain', { name })

  const works = [
    g ? translate('seo.galgameCount', { count: g }) : '',
    l ? translate('seo.lightNovelCount', { count: l }) : '',
  ]
    .filter(Boolean)
    .join(translate('common.listSeparator'))
  const countryText = p.country ? translate('seo.producer.country', { country: p.country }) : ''
  const worksText = works
    ? translate('seo.producer.works', { works })
    : translate('seo.producer.worksPlain')
  const fallbackDesc = translate('seo.producer.description', {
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
        { name: translate('seo.home'), item: '/' },
        { name, item: `/producers/${p.id}` },
      ]),
    ],
  }
}
