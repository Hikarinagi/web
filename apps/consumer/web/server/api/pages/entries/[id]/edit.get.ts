import type { ApiData } from '@hikarinagi/api-contract/v3'
import { createError, getRouterParam, type H3Event } from 'h3'
import { MATCHING_CODES } from '~/features/wiki/codes'
import type { EditableEntry } from '~/features/wiki/editor/draft'
import { fetchBackendData } from '~~/server/utils/backend-api'
import { definePageBffHandler } from '~~/server/utils/page-bff'

async function handler(event: H3Event) {
  const id = Number(getRouterParam(event, 'id'))
  if (!Number.isInteger(id) || id < 1) {
    throw createError({ statusCode: 400, statusMessage: 'Bad Request' })
  }
  const entry = await fetchBackendData(event, '/api/v3/wiki/entries/{id}', { path: { id } })
  const owner =
    entry.type === 'APPEARANCE'
      ? (entry.statements.find(item => item.property === 'WORK' && item.status !== 'DEPRECATED')
          ?.target ?? null)
      : null
  const [definitions, parts, references, related, history, watch] = await Promise.all([
    fetchBackendData(event, '/api/v3/wiki/definitions'),
    ['GAME', 'SERIES', 'APPEARANCE'].includes(entry.type)
      ? fetchBackendData(event, '/api/v3/wiki/entries/{id}/parts', { path: { id } })
      : Promise.resolve<EditableEntry[]>([]),
    owner?.type === 'GAME'
      ? fetchBackendData(event, '/api/v3/wiki/entries/{id}/references', { path: { id: owner.id } })
      : Promise.resolve<ApiData<'/api/v3/wiki/entries/{id}/references', 'get'>>([]),
    fetchBackendData(event, '/api/v3/wiki/entries/{id}/references', { path: { id } }),
    fetchBackendData(event, '/api/v3/wiki/changes', {
      query: { within: id, content: true, page: 1, page_size: 30 },
    }),
    fetchBackendData(event, '/api/v3/wiki/entries/{id}/watch', { path: { id } }),
  ])
  const visible = (item: EditableEntry): EditableEntry => ({
    ...item,
    statements: item.statements.filter(
      statement =>
        statement.property !== 'IDENTIFIER' || !MATCHING_CODES.includes(statement.code ?? ''),
    ),
  })
  const versions =
    owner?.type === 'GAME'
      ? references
          .filter(group => group.type === 'PRODUCT' && group.property === 'INCLUDED_GAME')
          .flatMap(group =>
            group.items.map(item => ({
              ...item.entry,
              platforms: [] as string[],
              date: null as string | null,
              precision: null as string | null,
            })),
          )
      : parts
          .filter(item => item.type === 'PRODUCT' || item.type === 'BOOK')
          .map(item => {
            const live = item.statements.filter(statement => statement.status !== 'DEPRECATED')
            const date = live.find(statement => statement.property === 'RELEASE_DATE')
            return {
              id: item.id,
              type: item.type,
              label: item.label,
              platforms: live.flatMap(statement =>
                statement.property === 'PLATFORM' && statement.code ? [statement.code] : [],
              ),
              date: date?.date ?? null,
              precision: date?.date_precision ?? null,
            }
          })
  return {
    entry: visible(entry),
    parts: parts.map(visible),
    versions,
    owner,
    references: related,
    history: history.items,
    watched: watch.watched,
    definitions: definitions.map(definition => ({
      ...definition,
      properties: definition.properties.map(property =>
        property.property === 'IDENTIFIER' && property.codes
          ? { ...property, codes: property.codes.filter(code => !MATCHING_CODES.includes(code)) }
          : property,
      ),
    })),
  }
}

export type EditorPageData = Awaited<ReturnType<typeof handler>>
export default definePageBffHandler(handler)
