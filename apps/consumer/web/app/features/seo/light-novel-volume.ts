import type { LightNovelVolumePageData } from '~~/server/api/pages/light-novel-volumes/[id].get'
import { getLightNovelTitle, getLightNovelVolumeTitle } from '~/utils/media/light-novel'
import { breadcrumbNode } from './shared'
import { zhText } from '~/utils/seo'
import { translate } from '~/utils/i18n'

export function lightNovelVolumeSeo(data: LightNovelVolumePageData) {
  const volume = data.volume
  const ln = data.light_novel
  const seriesName = getLightNovelTitle(ln)
  const volTitle = getLightNovelVolumeTitle(volume)
  const year = volume.publication_date ? new Date(volume.publication_date).getFullYear() : undefined

  const readable = volume.online_reading_available
  const releaseText = year ? translate('seo.releasedYear', { year }) : ''
  const readText = readable ? translate('seo.lightNovelVolume.readable') : ''
  const fallbackDesc = translate('seo.lightNovelVolume.description', {
    series: seriesName,
    volume: volTitle,
    released: releaseText,
    read: readText,
  })

  const book: Record<string, unknown> = {
    '@type': 'Book',
    name: `${seriesName} ${volTitle}`,
    isPartOf: { '@type': 'Book', name: seriesName },
  }
  if (volume.isbn) book.isbn = volume.isbn
  if (volume.publication_date) book.datePublished = volume.publication_date.slice(0, 10)
  if (volume.pages) book.numberOfPages = volume.pages

  return {
    title: translate(readable ? 'seo.lightNovelVolume.title' : 'seo.lightNovelVolume.titlePlain', {
      series: seriesName,
      volume: volTitle,
    }),
    headerTitle: volTitle,
    description: [zhText(volume.summary_cn), zhText(volume.summary), fallbackDesc],
    schema: [
      book,
      breadcrumbNode([
        { name: translate('seo.home'), item: '/' },
        { name: translate('common.kind.lightNovel'), item: '/light-novels' },
        { name: seriesName, item: `/light-novels/${ln.id}` },
        { name: volTitle, item: `/light-novel-volumes/${volume.id}` },
      ]),
    ],
  }
}
