import { getQuery, type H3Event } from 'h3'
import { readEnforcementQuery } from '~/features/space/enforcements'
import { fetchBackendData } from '../../../utils/backend-api'
import { definePageBffHandler } from '../../../utils/page-bff'

async function handler(event: H3Event) {
  const state = readEnforcementQuery(getQuery(event))
  const list = await fetchBackendData(event, '/api/v3/user/me/enforcements', {
    query: { page: state.page, page_size: state.page_size },
  })
  return { list, state }
}

export type EnforcementPageData = Awaited<ReturnType<typeof handler>>
export default definePageBffHandler(handler)
