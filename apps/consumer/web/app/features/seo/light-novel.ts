import type { LightNovelPageData } from '~~/server/api/pages/light-novels/[id].get'
import { getLightNovelTitle } from '~/utils/media/light-novel'
import { publicationStatusLabel } from '~/features/entry/status'
import { breadcrumbNode, ratingNode } from './shared'
import { zhText } from '~/utils/seo'
import type { translate } from '~/utils/i18n'

export function lightNovelSeo(data: LightNovelPageData, t: typeof translate) {
  const ln = data.light_novel
  const name = getLightNovelTitle(ln)
  const author = data.people.find(p => p.relation === 'author')?.person.name
  const bunko =
    data.producers.find(p => p.relation === 'bunko')?.producer.name ||
    data.producers.find(p => p.relation === 'publisher')?.producer.name
  const total = ln.total_volumes || data.volumes.length
  const status = publicationStatusLabel(ln.publication_status, t)
  const readable = data.volumes.some(volume => volume.online_reading_available)

  const parts = [
    author ? t('seo.author', { author }) : '',
    bunko ? t('seo.publisher', { publisher: bunko }) : '',
  ]
    .filter(Boolean)
    .join(t('common.listSeparator'))
  const byText = parts ? t('seo.lightNovel.by', { parts }) : t('seo.lightNovel.byPlain')
  const meta = [total ? t('seo.lightNovel.volumes', { count: total }) : '', status]
    .filter(Boolean)
    .join(t('common.commaSeparator'))
  const metaText = meta ? `${t('common.commaSeparator')}${meta}` : ''
  const readText = readable ? t('seo.lightNovel.readable') : ''
  const fallbackDesc = t('seo.lightNovel.description', {
    name,
    by: byText,
    meta: metaText,
    read: readText,
  })

  const book: Record<string, unknown> = { '@type': 'Book' }
  book.name = name
  if (ln.name_cn && ln.name && ln.name_cn !== ln.name) book.alternateName = ln.name
  if (author) book.author = { '@type': 'Person', name: author }
  if (bunko) book.publisher = { '@type': 'Organization', name: bunko }
  if (ln.publication_date) book.datePublished = ln.publication_date.slice(0, 10)
  const rating = ratingNode(data.rate_stats)
  if (rating) book.aggregateRating = rating

  return {
    title: t('seo.lightNovel.title', {
      name,
      author: author ? `${author} ` : '',
      read: readable ? t('seo.lightNovel.titleReadable') : '',
    }),
    headerTitle: name,
    description: [zhText(ln.summary_cn), zhText(ln.summary), fallbackDesc],
    schema: [
      book,
      breadcrumbNode([
        { name: t('seo.home'), item: '/' },
        { name: t('common.kind.lightNovel'), item: '/light-novels' },
        { name, item: `/light-novels/${ln.id}` },
      ]),
    ],
  }
}
