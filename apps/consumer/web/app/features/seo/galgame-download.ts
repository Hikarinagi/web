import type { GalgameDownloadsPageData } from '~~/server/api/pages/galgames/[id]/downloads.get'
import { breadcrumbNode } from './shared'
import { zhText } from '~/utils/seo'
import type { translate } from '~/utils/i18n'

export function galgameDownloadSeo(data: GalgameDownloadsPageData, t: typeof translate) {
  const g = data.galgame
  const name = g.trans_title || g.origin_title
  const developer = data.display.brands[0]?.text
  const resources = data.downloads?.resources ?? []
  const fileCount = resources.reduce((total, resource) => total + resource.files.length, 0)
  const platforms = [...new Set(resources.flatMap(resource => resource.platform))]

  const maker = developer ? t('seo.galgameDownload.maker', { developer }) : ''
  const countText = fileCount ? t('seo.galgameDownload.files', { count: fileCount }) : ''
  const platformText = platforms.length
    ? t('seo.galgameDownload.platforms', {
        platforms: platforms.join(t('common.listSeparator')),
      })
    : ''
  const fallbackDesc = t('seo.galgameDownload.description', {
    name,
    maker,
    files: countText,
    platforms: platformText,
  })

  return {
    title: t('seo.galgameDownload.title', { name }),
    headerTitle: t('seo.galgameDownload.headerTitle', { name }),
    description: [zhText(g.trans_intro), fallbackDesc],
    schema: [
      breadcrumbNode([
        { name: t('seo.home'), item: '/' },
        { name: 'Galgame', item: '/galgames' },
        { name, item: `/galgames/${g.id}` },
        { name: t('common.downloads'), item: `/galgames/${g.id}/downloads` },
      ]),
    ],
  }
}
