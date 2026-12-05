import type { ArticlePageData } from '~~/server/api/pages/articles/[id].get'
import type { translate } from '~/utils/i18n'
import { breadcrumbNode } from './shared'

export function articleSeo(data: ArticlePageData, t: typeof translate) {
  const a = data.article
  const isReview = Boolean(a.related_galgame_rate_id || a.related_light_novel_rate_id)
  const authorName = a.creator?.name
  const excerpt = a.content_meta.excerpt
  const kind = t(isReview ? 'common.kind.review' : 'common.kind.article')
  const byText = authorName ? t('seo.by', { name: authorName }) : ''
  const fallbackDesc = t('seo.article.description', { by: byText, kind, title: a.title })

  const article: Record<string, unknown> = { '@type': 'Article', headline: a.title }
  if (excerpt) article.description = excerpt
  if (authorName) article.author = { '@type': 'Person', name: authorName }
  article.datePublished = a.created_at
  article.dateModified = a.updated_at

  return {
    title: a.title,
    description: [excerpt, fallbackDesc],
    schema: [
      article,
      breadcrumbNode([
        { name: t('seo.home'), item: '/' },
        { name: a.title, item: `/articles/${a.id}` },
      ]),
    ],
  }
}
