import { createError, getQuery, getRouterParam, type H3Event } from 'h3'
import { CURRENT_VERSION, isReferenceVersion } from '~/features/developer/versions'
import {
  highlightOperation,
  reference,
  referenceEntry,
} from '../../../../../features/developer/reference'
import { referenceLocale } from '../../../../../features/developer/reference/text'
import { definePageBffHandler } from '../../../../../utils/page-bff'

async function handler(event: H3Event) {
  const version = getRouterParam(event, 'version')
  const id = getRouterParam(event, 'id')
  const base = useRuntimeConfig(event).public.openApiBase
  const locale = referenceLocale(getQuery(event).locale)
  const operations = isReferenceVersion(version) ? reference(version, locale, base).operations : []
  const at = operations.findIndex(operation => operation.id === id)
  const operation = operations[at]
  if (!operation) throw createError({ statusCode: 404, statusMessage: 'Not Found' })

  const entryAt = (index: number) => {
    const found = operations[index]
    return found ? referenceEntry(found) : null
  }
  return {
    open_api_base: base,
    operation: await highlightOperation(operation),
    successors:
      version === CURRENT_VERSION
        ? []
        : reference(CURRENT_VERSION, locale, base)
            .operations.filter(item => operation.counterparts.includes(item.id))
            .map(referenceEntry),
    prev: entryAt(at - 1),
    next: entryAt(at + 1),
  }
}

export type DevelopersApiOperationPageData = Awaited<ReturnType<typeof handler>>

export default definePageBffHandler(handler, {
  cache: { header: 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400' },
})
