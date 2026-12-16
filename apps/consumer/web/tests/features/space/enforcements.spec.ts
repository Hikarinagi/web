import { describe, expect, it } from 'vitest'
import {
  enforcementAction,
  enforcementBff,
  enforcementLink,
  enforcementTarget,
  readEnforcementQuery,
} from '../../../app/features/space/enforcements'

describe('space/enforcements', () => {
  it('reads the page from the address and keeps the first page out of the request', () => {
    expect(readEnforcementQuery({ page: '3' })).toEqual({ page: 3, page_size: 20 })
    expect(readEnforcementQuery({ page: 'x' })).toEqual({ page: 1, page_size: 20 })
    expect(enforcementBff({ page: 1, page_size: 20 })).toBe('/api/pages/setting/enforcement')
    expect(enforcementBff({ page: 3, page_size: 20 })).toBe('/api/pages/setting/enforcement?page=3')
  })

  it('tells account enforcements from content, and names each action the page lists', () => {
    expect(enforcementTarget(null)).toBe('account')
    expect(enforcementTarget('manga_rate')).toBe('manga_rate')
    expect(enforcementAction('REMOVE')).toBe('REMOVE')
    expect(enforcementAction('RESTRICT')).toBe('RESTRICT')
  })

  it('links only to content that has a page of its own', () => {
    const link = (target_type: string | null, target_id: string | null = '7') =>
      enforcementLink({ target_type, target_id }, 4)
    expect(link('post')).toBe('/posts/7')
    expect(link('article')).toBe('/articles/7')
    expect(link('topic')).toBe('/topics/7')
    expect(link('favorite_collection')).toBe('/space/4/favorites/7')
    expect(link('user_profile')).toBe('/space/4')
    expect(link('user_image')).toBe('/space/4')
    expect(link('comment')).toBeNull()
    expect(link('galgame_rate')).toBeNull()
    expect(link(null, null)).toBeNull()
  })
})
