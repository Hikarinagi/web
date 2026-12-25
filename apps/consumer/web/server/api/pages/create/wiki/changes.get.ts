import { getQuery, type H3Event } from 'h3'
import { readChangesQuery } from '~/features/wiki/changes'
import { fetchBackendData } from '~~/server/utils/backend-api'
import { definePageBffHandler } from '~~/server/utils/page-bff'

async function handler(event: H3Event) {
  const state = readChangesQuery(getQuery(event))
  const query = { page: state.page, page_size: state.page_size }
  const [list, fine] = await Promise.all([
    state.f === 'mine'
      ? fetchBackendData(event, '/api/v3/user/me/wiki/edits', { query })
      : state.f === 'watched'
        ? fetchBackendData(event, '/api/v3/user/me/wiki/watchlist', { query })
        : fetchBackendData(event, '/api/v3/wiki/changes', {
            query: state.f === 'unchecked' ? { ...query, unpatrolled: true } : query,
          }),
    state.f === 'unchecked' ? fetchBackendData(event, '/api/v3/wiki/changes/fine') : null,
  ])
  return { list, state, fine: fine?.edit_ids ?? [] }
}

export type ChangesPageData = Awaited<ReturnType<typeof handler>>
export default definePageBffHandler(handler)
