import { readPageQuery } from '#shared/utils/query'

export const ENFORCEMENT_PAGE_SIZE = 20

export const ENFORCEMENT_TARGETS = [
  'post',
  'article',
  'comment',
  'galgame_rate',
  'light_novel_rate',
  'light_novel_volume_rate',
  'manga_rate',
  'topic',
  'emoji_set',
  'favorite_collection',
  'user_profile',
  'user_image',
] as const

export interface EnforcementResultsState {
  page: number
  page_size: number
}

export function readEnforcementQuery(query: Record<string, unknown>): EnforcementResultsState {
  return { page: readPageQuery(query), page_size: ENFORCEMENT_PAGE_SIZE }
}

export function enforcementBff(state: EnforcementResultsState): `/api/pages/${string}` {
  return state.page > 1
    ? `/api/pages/setting/enforcement?page=${state.page}`
    : '/api/pages/setting/enforcement'
}

export const ENFORCEMENT_ACTIONS = ['VOID', 'REMOVE', 'WARN', 'RESTRICT', 'BAN'] as const

export function enforcementTarget(
  type: string | null,
): (typeof ENFORCEMENT_TARGETS)[number] | 'account' {
  return ENFORCEMENT_TARGETS.find(target => target === type) ?? 'account'
}

export function enforcementAction(action: string): (typeof ENFORCEMENT_ACTIONS)[number] {
  return ENFORCEMENT_ACTIONS.find(known => known === action) ?? 'VOID'
}

export function enforcementLink(
  target: { target_type: string | null; target_id: string | null },
  userId: number,
): string | null {
  switch (target.target_type) {
    case 'post':
      return `/posts/${target.target_id}`
    case 'article':
      return `/articles/${target.target_id}`
    case 'topic':
      return `/topics/${target.target_id}`
    case 'favorite_collection':
      return `/space/${userId}/favorites/${target.target_id}`
    case 'user_profile':
    case 'user_image':
      return `/space/${userId}`
    default:
      return null
  }
}
