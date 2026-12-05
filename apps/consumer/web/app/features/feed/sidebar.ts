import type { ApiData } from '@hikarinagi/api-contract/v3'

export type SidebarRateItem = ApiData<'/api/v3/user/me/rates', 'get'>['items'][number]
export type SidebarSuggestedUser = ApiData<'/api/v3/user/me/suggestions', 'get'>['items'][number]
export type SidebarTopic = { id: number; name: string; use_count: number }
