import type { PostPageData } from '~~/server/api/pages/posts/[id].get'
import type { translate } from '~/utils/i18n'
import { breadcrumbNode } from './shared'

export function postSeo(data: PostPageData, t: typeof translate) {
  const p = data.post
  const authorName = p.creator?.name
  const excerpt = p.content_meta.excerpt
  const title = p.title || excerpt || t('common.kind.shortPost')
  const byText = authorName ? t('seo.by', { name: authorName }) : ''
  const fallbackDesc = t('seo.post.description', { by: byText })

  const article: Record<string, unknown> = { '@type': 'Article', headline: title }
  if (excerpt) article.description = excerpt
  if (authorName) article.author = { '@type': 'Person', name: authorName }
  article.datePublished = p.created_at
  article.dateModified = p.updated_at

  return {
    title,
    description: [excerpt, fallbackDesc],
    schema: [
      article,
      breadcrumbNode([
        { name: t('seo.home'), item: '/' },
        { name: title, item: `/posts/${p.id}` },
      ]),
    ],
  }
}
