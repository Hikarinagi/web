import type { MangaPageData } from '~~/server/api/pages/mangas/[id].get'
import { getMangaTitle } from '~/utils/media/manga'
import { publicationStatusLabel } from '~/features/entry/status'
import { breadcrumbNode, ratingNode } from './shared'
import { zhText } from '~/utils/seo'
import type { translate } from '~/utils/i18n'

export function mangaSeo(data: MangaPageData, t: typeof translate) {
  const manga = data.manga
  const name = getMangaTitle(manga)
  const author = data.people.find(p => p.code === 'AUTHOR')?.person.name
  const magazine = data.producers.find(p => p.code === 'MAGAZINE')?.producer.name
  const publisher = data.producers.find(p => p.code === 'PUBLISHER')?.producer.name
  const volumeCount = data.volumes.length
  const status = publicationStatusLabel(manga.publication_status, t)
  const readable = data.chapters.some(chapter => chapter.readable)

  const parts = [
    author ? t('seo.author', { author }) : '',
    magazine
      ? t('seo.manga.magazine', { magazine })
      : publisher
        ? t('seo.publisher', { publisher })
        : '',
  ]
    .filter(Boolean)
    .join(t('common.listSeparator'))
  const byText = parts ? t('seo.manga.by', { parts }) : t('seo.manga.byPlain')
  const meta = [volumeCount ? t('seo.manga.volumes', { count: volumeCount }) : '', status]
    .filter(Boolean)
    .join(t('common.commaSeparator'))
  const metaText = meta ? `${t('common.commaSeparator')}${meta}` : ''
  const readText = readable ? t('seo.manga.readable') : ''
  const fallbackDesc = t('seo.manga.description', {
    name,
    by: byText,
    meta: metaText,
    read: readText,
  })

  const comic: Record<string, unknown> = { '@type': 'ComicSeries' }
  comic.name = name
  if (manga.name_cn && manga.name && manga.name_cn !== manga.name) comic.alternateName = manga.name
  if (author) comic.author = { '@type': 'Person', name: author }
  if (publisher) comic.publisher = { '@type': 'Organization', name: publisher }
  if (manga.publication_date) comic.datePublished = manga.publication_date.slice(0, 10)
  const rating = ratingNode(data.rate_stats)
  if (rating) comic.aggregateRating = rating

  return {
    title: t('seo.manga.title', {
      name,
      author: author ? `${author} ` : '',
      read: readable ? t('seo.manga.titleReadable') : '',
    }),
    headerTitle: name,
    description: [zhText(manga.summary_cn), zhText(manga.summary), fallbackDesc],
    schema: [
      comic,
      breadcrumbNode([
        { name: t('seo.home'), item: '/' },
        { name: t('common.kind.manga'), item: '/mangas' },
        { name, item: `/mangas/${manga.id}` },
      ]),
    ],
  }
}
