import { describe, expect, it } from 'vitest'
import * as v from 'valibot'
import { saveSchema } from '~/features/wiki/schemas/save.schema'

const issues = (values: unknown) =>
  (v.safeParse(saveSchema, values).issues ?? []).map(issue => [
    issue.path?.map(item => item.key).join('.'),
    issue.message,
  ])

describe('saveSchema', () => {
  it('saves without a note or a source', () => {
    expect(issues({ note: '', url: '' })).toEqual([])
    expect(issues({ note: null, url: null })).toEqual([])
  })

  it('takes as a source only a web address', () => {
    expect(issues({ note: '', url: 'https://project-navel.com/' })).toEqual([])
    expect(issues({ note: '', url: 'project-navel.com' })).toEqual([
      ['url', '网址应以 http:// 或 https:// 开头'],
    ])
  })
})
