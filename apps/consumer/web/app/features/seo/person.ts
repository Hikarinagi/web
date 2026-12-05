import type { PeoplePageData } from '~~/server/api/pages/people/[id].get'
import { breadcrumbNode } from './shared'
import { zhText } from '~/utils/seo'
import { translate } from '~/utils/i18n'

export function personSeo(data: PeoplePageData) {
  const p = data.person
  const name = p.trans_name || p.name
  const gWorks = data.stats.media.galgame
  const cvChars = data.stats.voices
  const l = data.stats.media.light_novel
  const hasG = gWorks > 0 || cvChars > 0
  const scope =
    hasG && l
      ? translate('seo.galgameAndLightNovel')
      : hasG
        ? 'Galgame'
        : l
          ? translate('common.kind.lightNovel')
          : ''
  const title = scope
    ? translate('seo.person.title', { name, scope })
    : translate('seo.person.titlePlain', { name })

  const works = [
    gWorks
      ? translate('seo.galgameCount', { count: gWorks })
      : cvChars
        ? translate('seo.person.voices', { count: cvChars })
        : '',
    l ? translate('seo.lightNovelCount', { count: l }) : '',
  ]
    .filter(Boolean)
    .join(translate('common.listSeparator'))
  const worksText = works ? translate('seo.person.works', { works }) : ''
  const fallbackDesc = translate('seo.person.description', { name, works: worksText })

  const alt = [p.trans_name && p.name !== p.trans_name ? p.name : '', ...(p.aliases ?? [])].filter(
    Boolean,
  )
  const person: Record<string, unknown> = { '@type': 'Person', name }
  if (alt.length) person.alternateName = alt

  return {
    title,
    headerTitle: name,
    description: [zhText(p.trans_intro), zhText(p.intro), fallbackDesc],
    schema: [
      person,
      breadcrumbNode([
        { name: translate('seo.home'), item: '/' },
        { name, item: `/people/${p.id}` },
      ]),
    ],
  }
}
