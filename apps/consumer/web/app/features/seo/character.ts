import type { CharacterPageData } from '~~/server/api/pages/characters/[id].get'
import { breadcrumbNode } from './shared'
import { zhText } from '~/utils/seo'
import type { translate } from '~/utils/i18n'

export function characterSeo(data: CharacterPageData, t: typeof translate) {
  const c = data.character
  const name = c.trans_name || c.name
  const firstG = data.galgames?.items?.[0]
  const firstL = data.light_novels?.items?.[0]
  const work = firstG
    ? firstG.galgame.trans_title || firstG.galgame.origin_title
    : firstL
      ? firstL.light_novel.name_cn || firstL.light_novel.name
      : undefined
  const cv = firstG?.actors?.[0]?.name

  const workText = work ? t('seo.character.work', { work }) : ''
  const cvText = cv ? t('seo.character.cv', { cv }) : ''
  const fallbackDesc = t('seo.character.description', {
    name,
    work: workText,
    cv: cvText,
  })

  const alt = [c.trans_name && c.name !== c.trans_name ? c.name : '', ...(c.aliases ?? [])].filter(
    Boolean,
  )
  const person: Record<string, unknown> = { '@type': 'Person', name }
  if (alt.length) person.alternateName = alt

  return {
    title: work
      ? t('seo.character.titleWithWork', { name, work })
      : t('seo.character.title', { name }),
    headerTitle: name,
    description: [zhText(c.trans_intro), zhText(c.intro), fallbackDesc],
    schema: [
      person,
      breadcrumbNode([
        { name: t('seo.home'), item: '/' },
        { name, item: `/characters/${c.id}` },
      ]),
    ],
  }
}
