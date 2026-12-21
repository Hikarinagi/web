import type { GalgamePageData } from '~~/server/api/pages/galgames/[id].get'
import { breadcrumbNode, ratingNode, workTitle } from './shared'
import { zhText } from '~/utils/seo'
import type { translate } from '~/utils/i18n'

function creditName(data: GalgamePageData, roles: string[]) {
  for (const role of roles) {
    const hit = data.credits.groups.find(group => group.code === role)?.credits[0]
    if (hit) return hit.text
  }
  return undefined
}

export function galgameSeo(data: GalgamePageData, t: typeof translate) {
  const g = data.galgame
  const name = g.trans_title || g.origin_title
  const developer = creditName(data, ['DEVELOPER', 'PUBLISHER'])
  const platform = g.platforms[0]
  const year = g.release_date ? new Date(g.release_date).getFullYear() : undefined

  const hasDownload = g.download_resource_count > 0
  const maker = developer ? t('seo.galgame.maker', { developer }) : ''
  const plat = platform ? t('seo.galgame.platform', { platform }) : ''
  const prefix = `${maker}${plat}`
  const head = prefix
    ? t('seo.galgame.head', { name, prefix })
    : t('seo.galgame.headPlain', { name })
  const releaseText = year ? t('seo.galgame.released', { year }) : ''
  const downloadText = hasDownload ? t('seo.galgame.download') : ''
  const fallbackDesc = t('seo.galgame.description', {
    head,
    released: releaseText,
    download: downloadText,
  })

  const aliases =
    data.facts.find(fact => fact.property === 'ALIAS')?.values.map(value => value.text) ?? []
  const otherNames = [...new Set([g.origin_title, ...aliases])].filter(other => other !== name)

  const videoGame: Record<string, unknown> = { '@type': 'VideoGame', name }
  if (otherNames.length) videoGame.alternateName = otherNames
  if (g.origin_lang) videoGame.inLanguage = g.origin_lang
  if (g.release_date) videoGame.datePublished = g.release_date.slice(0, 10)
  if (g.platforms.length) videoGame.gamePlatform = g.platforms
  const publisher = creditName(data, ['PUBLISHER', 'DEVELOPER'])
  if (publisher) videoGame.publisher = { '@type': 'Organization', name: publisher }
  const rating = ratingNode(data.rate_stats)
  if (rating) videoGame.aggregateRating = rating

  return {
    title: workTitle(
      t,
      name,
      [g.origin_title, aliases.find(alias => alias !== name && zhText(alias))],
      t('seo.galgame.title'),
    ),
    headerTitle: name,
    description: [zhText(g.trans_intro), zhText(g.origin_intro), fallbackDesc],
    schema: [
      videoGame,
      breadcrumbNode([
        { name: t('seo.home'), item: '/' },
        { name: 'Galgame', item: '/galgames' },
        { name, item: `/galgames/${g.id}` },
      ]),
    ],
  }
}
