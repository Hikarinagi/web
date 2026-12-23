import { describe, expect, it } from 'vitest'
import {
  enforcementAction,
  enforcementBff,
  enforcementEdit,
  enforcementLink,
  enforcementTarget,
  readEnforcementQuery,
} from '../../../app/features/space/enforcements'

describe('space/enforcements', () => {
  it('reads the state, kind and page from the address and leaves the defaults out of the request', () => {
    expect(readEnforcementQuery({ page: '3', state: 'ended', kind: 'rate' })).toEqual({
      page: 3,
      page_size: 20,
      state: 'ended',
      kind: 'rate',
    })
    expect(readEnforcementQuery({ page: 'x', state: 'gone', kind: 'nope' })).toEqual({
      page: 1,
      page_size: 20,
      state: 'active',
      kind: null,
    })
    expect(enforcementBff(readEnforcementQuery({}))).toBe('/api/pages/setting/enforcement')
    expect(enforcementBff(readEnforcementQuery({ page: '2', state: 'ended', kind: 'post' }))).toBe(
      '/api/pages/setting/enforcement?state=ended&kind=post&page=2',
    )
  })

  it('tells account enforcements from content, and names each action the page lists', () => {
    expect(enforcementTarget(null)).toBe('account')
    expect(enforcementTarget('manga_rate')).toBe('manga_rate')
    expect(enforcementTarget('manga_project')).toBe('manga_project')
    expect(enforcementAction('REMOVE')).toBe('REMOVE')
  })

  it('opens the page the content sits on, scrolled to a comment and through the work of a rating', () => {
    const at = (link: {
      kind: string
      id: number
      parent_id: number | null
      comment_id: number | null
    }) => enforcementLink({ target_type: 'comment', target_id: '9', link }, 4)
    expect(at({ kind: 'post', id: 42, parent_id: null, comment_id: null })).toBe('/posts/42')
    expect(at({ kind: 'article', id: 61, parent_id: null, comment_id: 9 })).toBe(
      '/articles/61?comment=9#comment-9',
    )
    expect(at({ kind: 'light_novel_volume_rate', id: 5, parent_id: 8, comment_id: null })).toBe(
      '/light-novel-volumes/8/rates/5',
    )
    const own = (target_type: string | null) =>
      enforcementLink({ target_type, target_id: '7', link: null }, 4)
    expect(own('topic')).toBe('/topics/7')
    expect(own('favorite_collection')).toBe('/space/4/favorites/7')
    expect(own('user_profile')).toBe('/space/4')
    expect(own('manga_project')).toBe('/create/manga/7')
    expect(own('novel_project')).toBe('/create/projects/7')
    expect(own(null)).toBeNull()
  })

  it('sends a rejection still in effect to where it can be fixed, and nothing else', () => {
    const item = (fields: Record<string, unknown>) =>
      enforcementEdit(
        {
          action: 'VOID',
          active: true,
          target_type: 'post',
          target_id: '42',
          link: { kind: 'post', id: 42, parent_id: null, comment_id: null },
          ...fields,
        },
        4,
      )
    expect(item({})).toBe('/posts/42/edit')
    expect(item({ target_type: 'article', target_id: '61' })).toBe('/articles/61/edit')
    expect(item({ target_type: 'user_profile' })).toBe('/setting')
    expect(item({ action: 'REMOVE' })).toBeNull()
    expect(item({ active: false })).toBeNull()
    expect(item({ target_type: 'emoji_set' })).toBeNull()
  })
})
