import type { MangaVolumePageData } from '~~/server/api/pages/manga-volumes/[id].get'
import { getMangaVolumeTitle } from '~/utils/media/manga'
import { breadcrumbNode } from './shared'
import { zhText } from '~/utils/seo'
import type { translate } from '~/utils/i18n'

export function mangaVolumeSeo(data: MangaVolumePageData, t: typeof translate) {
  const volume = data.volume
  const manga = volume.manga
  const seriesName = manga.name_cn || manga.name
  const volTitle = getMangaVolumeTitle(volume, t)
  const year = volume.publication_date ? new Date(volume.publication_date).getFullYear() : undefined

  const releaseText = year ? t('seo.releasedYear', { year }) : ''
  const fallbackDesc = t('seo.mangaVolume.description', {
    series: seriesName,
    volume: volTitle,
    released: releaseText,
  })

  const book: Record<string, unknown> = {
    '@type': 'Book',
    name: `${seriesName} ${volTitle}`,
    isPartOf: { '@type': 'Book', name: seriesName },
  }
  if (volume.isbn) book.isbn = volume.isbn
  if (volume.publication_date) book.datePublished = volume.publication_date.slice(0, 10)
  if (volume.page_count) book.numberOfPages = volume.page_count

  return {
    title: t('seo.mangaVolume.title', { series: seriesName, volume: volTitle }),
    headerTitle: volTitle,
    description: [zhText(volume.summary_cn), zhText(volume.summary), fallbackDesc],
    schema: [
      book,
      breadcrumbNode([
        { name: t('seo.home'), item: '/' },
        { name: t('common.kind.manga'), item: '/mangas' },
        { name: seriesName, item: `/mangas/${manga.id}` },
        { name: volTitle, item: `/manga-volumes/${volume.id}` },
      ]),
    ],
  }
}
