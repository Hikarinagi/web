import { describe, expect, it } from 'vitest'
import { roleLabel } from '~/features/entry/role'
import { knownWorks, type PersonWork } from '~/features/person/works'
import { valueText } from '~/features/wiki/value-text'

describe('roleLabel', () => {
  it('calls the publisher of a book, a version set or a series its publishing house', () => {
    expect(roleLabel('PUBLISHER', 'BOOK')).toBe('出版社')
    expect(roleLabel('PUBLISHER', 'VOLUME_SET')).toBe('出版社')
    expect(roleLabel('PUBLISHER', 'SERIES')).toBe('出版社')
  })

  it('keeps the publisher of a game or a release, or of an unknown entry, as before', () => {
    expect(roleLabel('PUBLISHER', 'PRODUCT')).toBe('发行')
    expect(roleLabel('PUBLISHER', 'GAME')).toBe('发行')
    expect(roleLabel('PUBLISHER', null)).toBe('发行')
  })

  it('names every other role the same on any entry', () => {
    expect(roleLabel('LABEL', 'BOOK')).toBe('文库')
    expect(roleLabel('CHINESE_PUBLISHER', 'BOOK')).toBe('中文版出版社')
    expect(roleLabel('DEVELOPER', 'PRODUCT')).toBe('开发')
    expect(roleLabel('RETIRED', 'BOOK')).toBe('RETIRED')
  })
})

describe('valueText of a credit', () => {
  it('names the role by the entry the credit belongs to', () => {
    const credit = { property: 'CREDIT' as const, text: 'KADOKAWA', code: 'PUBLISHER' }
    expect(valueText(credit, 'BOOK')).toBe('KADOKAWA（出版社）')
    expect(valueText(credit, 'VOLUME_SET')).toBe('KADOKAWA（出版社）')
    expect(valueText(credit, 'PRODUCT')).toBe('KADOKAWA（发行）')
    expect(valueText(credit)).toBe('KADOKAWA（发行）')
  })
})

describe('the works of a person', () => {
  it('names the publisher of a light novel or manga as its publishing house and keeps it for a game', () => {
    const work = (kind: PersonWork['kind'], id: number): PersonWork => ({
      kind,
      id,
      title: `${kind}`,
      original: `${kind}`,
      cover: { src: `${kind}.webp` } as PersonWork['cover'],
      date: null,
      by: null,
      roles: ['AUTHOR', 'PUBLISHER'],
      rating: { average: null, count: id },
    })
    const subs = knownWorks([work('novel', 3), work('manga', 2), work('game', 1)], []).map(
      item => item.sub,
    )
    expect(subs).toEqual(['作者、出版社', '作者、出版社', '作者、发行'])
  })
})
