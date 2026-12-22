import { createError, getQuery, getRouterParam, type H3Event } from 'h3'
import { isReferenceVersion } from '~/features/developer/versions'
import { reference, referenceEntry } from '../../../../../features/developer/reference'
import { referenceLocale } from '../../../../../features/developer/reference/text'
import { definePageBffHandler } from '../../../../../utils/page-bff'

function handler(event: H3Event) {
  const version = getRouterParam(event, 'version')
  if (!isReferenceVersion(version))
    throw createError({ statusCode: 404, statusMessage: 'Not Found' })

  const base = useRuntimeConfig(event).public.openApiBase
  const { tags, operations } = reference(version, referenceLocale(getQuery(event).locale), base)
  return {
    version,
    groups: tags.map(tag => ({
      ...tag,
      operations: operations.filter(operation => operation.tag === tag.tag).map(referenceEntry),
    })),
  }
}

export type DevelopersApiIndexPageData = ReturnType<typeof handler>

export default definePageBffHandler(handler, {
  cache: { header: 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400' },
})
