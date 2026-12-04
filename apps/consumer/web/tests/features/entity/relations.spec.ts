import { describe, expect, it } from 'vitest'
import { mapVoiceItems, mapWorkItems } from '../../../app/features/entity/relations'

describe('mapWorkItems', () => {
  const series = {
    id: 7,
    name: '作品',
    name_cn: null,
    covers: [],
    publication_date: null,
  }

  it('names a book credit by its role code, whatever the old role vocabulary held', () => {
    const [novel] = mapWorkItems(
      [{ codes: ['AUTHOR', 'EDITOR'], relation: 'other', note: null, light_novel: series }],
      'person-light-novel',
    )
    const [manga] = mapWorkItems(
      [{ codes: ['ART_BY', 'CHARACTER_DESIGN'], roles: ['ART'], manga: series }],
      'person-manga',
    )

    expect(novel?.rolePill).toBe('作者 / 编者')
    expect(manga?.rolePill).toBe('作画 / 人物设定')
  })

  it('names the publisher of a light novel or manga as its publishing house and keeps it for a game', () => {
    const [novel] = mapWorkItems(
      [{ codes: ['PUBLISHER'], relation: 'other', note: null, light_novel: series }],
      'person-light-novel',
    )
    const [manga] = mapWorkItems([{ codes: ['PUBLISHER'], manga: series }], 'person-manga')
    const [game] = mapWorkItems(
      [
        {
          codes: ['PUBLISHER'],
          galgame: { id: 1, origin_title: '作品', trans_title: null, covers: [] },
        },
      ],
      'person-galgame',
    )

    expect(novel?.rolePill).toBe('出版社')
    expect(manga?.rolePill).toBe('出版社')
    expect(game?.rolePill).toBe('发行')
  })
})

describe('mapVoiceItems', () => {
  it('summarizes all works on one unique character card', () => {
    const items = mapVoiceItems([
      {
        character: {
          id: 92525,
          name: '中野一花',
          trans_name: null,
          image: null,
        },
        galgames: [
          { id: 1, origin_title: '五等分のプリンセス', trans_title: null, release_date: null },
          {
            id: 2,
            origin_title: 'ごとぱずストーリー',
            trans_title: '花嫁物语',
            release_date: null,
          },
          { id: 3, origin_title: '五等分の花嫁', trans_title: null, release_date: null },
        ],
      },
    ])

    expect(items).toEqual([
      {
        to: '/characters/92525?work=galgame:1',
        image: null,
        name: '中野一花',
        sub: '出演 3 部作品：五等分のプリンセス / 花嫁物语 等',
      },
    ])
  })

  it('keeps the concise single-work label', () => {
    const [item] = mapVoiceItems([
      {
        character: { id: 1, name: '角色', trans_name: null, image: null },
        galgames: [{ id: 1, origin_title: '作品', trans_title: null, release_date: null }],
      },
    ])

    expect(item?.sub).toBe('出自 作品')
  })
})
