import type { H3Event } from 'h3'
import { fetchBackendData } from '../../../utils/backend-api'
import { definePageBffHandler } from '../../../utils/page-bff'

async function handler(event: H3Event) {
  const [manga, novel, release] = await Promise.all([
    fetchBackendData(event, '/api/v3/reader/me/manga/notification'),
    fetchBackendData(event, '/api/v3/reader/me/novel/notification'),
    fetchBackendData(event, '/api/v3/user/me/following/notification'),
  ])
  return { manga, novel, release }
}

export type NotificationPageData = Awaited<ReturnType<typeof handler>>
export default definePageBffHandler(handler)
