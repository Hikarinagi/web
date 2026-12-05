import type { PostPageData } from '~~/server/api/pages/posts/[id].get'
import { translate } from '~/utils/i18n'
import { breadcrumbNode } from './shared'

export function postSeo(data: PostPageData) {
  const p = data.post
  const authorName = p.creator?.name
  const excerpt = p.content_meta.excerpt
  const title = p.title || excerpt || translate('common.kind.shortPost')
  const byText = authorName ? translate('seo.by', { name: authorName }) : ''
  const fallbackDesc = translate('seo.post.description', { by: byText })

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
        { name: translate('seo.home'), item: '/' },
        { name: title, item: `/posts/${p.id}` },
      ]),
    ],
  }
}
