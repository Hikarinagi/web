import type { PeoplePageData } from '~~/server/api/pages/people/[id].get'
import { breadcrumbNode } from './shared'
import { zhText } from '~/utils/seo'
import type { translate } from '~/utils/i18n'

export function personSeo(data: PeoplePageData, t: typeof translate) {
  const p = data.person
  const name = p.trans_name || p.name
  const gWorks = data.stats.media.galgame
  const cvChars = data.stats.voices
  const l = data.stats.media.light_novel
  const hasG = gWorks > 0 || cvChars > 0
  const scope =
    hasG && l
      ? t('seo.galgameAndLightNovel')
      : hasG
        ? 'Galgame'
        : l
          ? t('common.kind.lightNovel')
          : ''
  const title = scope
    ? t('seo.person.title', { name, scope })
    : t('seo.person.titlePlain', { name })

  const works = [
    gWorks
      ? t('seo.galgameCount', { count: gWorks })
      : cvChars
        ? t('seo.person.voices', { count: cvChars })
        : '',
    l ? t('seo.lightNovelCount', { count: l }) : '',
  ]
    .filter(Boolean)
    .join(t('common.listSeparator'))
  const worksText = works ? t('seo.person.works', { works }) : ''
  const fallbackDesc = t('seo.person.description', { name, works: worksText })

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
        { name: t('seo.home'), item: '/' },
        { name, item: `/people/${p.id}` },
      ]),
    ],
  }
}
