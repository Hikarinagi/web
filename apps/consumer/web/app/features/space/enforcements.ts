import { readPageQuery } from '#shared/utils/query'

export const ENFORCEMENT_PAGE_SIZE = 20

export const ENFORCEMENT_STATES = ['active', 'ended'] as const

export const ENFORCEMENT_KINDS = ['post', 'article', 'comment', 'rate', 'account', 'other'] as const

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
  'manga_project',
  'novel_project',
] as const

export const ENFORCEMENT_ACTIONS = ['VOID', 'REMOVE', 'RESTRICT', 'BAN'] as const

export interface EnforcementResultsState {
  page: number
  page_size: number
  state: (typeof ENFORCEMENT_STATES)[number]
  kind: (typeof ENFORCEMENT_KINDS)[number] | null
}

export function readEnforcementQuery(query: Record<string, unknown>): EnforcementResultsState {
  return {
    page: readPageQuery(query),
    page_size: ENFORCEMENT_PAGE_SIZE,
    state: ENFORCEMENT_STATES.find(state => state === query.state) ?? 'active',
    kind: ENFORCEMENT_KINDS.find(kind => kind === query.kind) ?? null,
  }
}

export function enforcementQuery(state: EnforcementResultsState): Record<string, string> {
  return {
    ...(state.state === 'ended' ? { state: 'ended' } : {}),
    ...(state.kind ? { kind: state.kind } : {}),
    ...(state.page > 1 ? { page: String(state.page) } : {}),
  }
}

export function enforcementBff(state: EnforcementResultsState): `/api/pages/${string}` {
  const query = new URLSearchParams(enforcementQuery(state)).toString()
  return query ? `/api/pages/setting/enforcement?${query}` : '/api/pages/setting/enforcement'
}

export function enforcementTarget(
  type: string | null,
): (typeof ENFORCEMENT_TARGETS)[number] | 'account' {
  return ENFORCEMENT_TARGETS.find(target => target === type) ?? 'account'
}

export function enforcementAction(action: string): (typeof ENFORCEMENT_ACTIONS)[number] {
  return ENFORCEMENT_ACTIONS.find(known => known === action) ?? 'VOID'
}

const PAGE_ROUTE: Record<string, string> = {
  post: '/posts',
  article: '/articles',
  galgame: '/galgames',
  light_novel: '/light-novels',
  light_novel_volume: '/light-novel-volumes',
  person: '/people',
  producer: '/producers',
  character: '/characters',
}

const RATE_ROUTE: Record<string, string> = {
  galgame_rate: '/galgames',
  light_novel_rate: '/light-novels',
  light_novel_volume_rate: '/light-novel-volumes',
  manga_rate: '/mangas',
}

export function enforcementLink(
  item: {
    target_type: string | null
    target_id: string | null
    link: { kind: string; id: number; parent_id: number | null; comment_id: number | null } | null
  },
  userId: number,
): string | null {
  const { link } = item
  if (link) {
    const anchor = link.comment_id ? `?comment=${link.comment_id}#comment-${link.comment_id}` : ''
    const rate = RATE_ROUTE[link.kind]
    if (rate && link.parent_id) return `${rate}/${link.parent_id}/rates/${link.id}${anchor}`
    const page = PAGE_ROUTE[link.kind]
    return page ? `${page}/${link.id}${anchor}` : null
  }
  switch (item.target_type) {
    case 'topic':
      return `/topics/${item.target_id}`
    case 'favorite_collection':
      return `/space/${userId}/favorites/${item.target_id}`
    case 'user_profile':
    case 'user_image':
      return `/space/${userId}`
    case 'manga_project':
      return `/create/manga/${item.target_id}`
    case 'novel_project':
      return `/create/projects/${item.target_id}`
    default:
      return null
  }
}

export function enforcementEdit(
  item: {
    action: string
    active: boolean
    target_type: string | null
    target_id: string | null
    link: { kind: string; id: number; parent_id: number | null; comment_id: number | null } | null
  },
  userId: number,
): string | null {
  if (item.action !== 'VOID' || !item.active) return null
  switch (item.target_type) {
    case 'post':
      return `/posts/${item.target_id}/edit`
    case 'article':
      return `/articles/${item.target_id}/edit`
    case 'galgame_rate':
    case 'light_novel_rate':
    case 'light_novel_volume_rate':
    case 'manga_rate':
    case 'comment':
      return enforcementLink(item, userId)
    case 'user_profile':
    case 'user_image':
      return '/setting'
    default:
      return null
  }
}
