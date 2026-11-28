import { describe, expect, it } from 'vitest'
import type { ContentLimits } from '~/utils/media/image'
import { imageLimit, imageSourceSafety } from '~/utils/media/image'
import {
  appearancesOf,
  characterPath,
  galgameCast,
  pickAppearance,
  readSpoiler,
  readWork,
  viewOf,
  voiceSummary,
  type Appearance,
} from '~/features/character/appearances'

const blankProfile = {
  gender: null,
  gender_label: null,
  age: null,
  birthday: null,
  height: null,
  weight: null,
  measurements: null,
  blood_type: null,
  shown: { birthday: null, height: null, weight: null, measurements: null },
}

const relation = (overrides: Record<string, unknown> = {}) => ({
  group: null,
  label: null,
  role: 'MAIN',
  image: null,
  intro: null,
  trans_intro: null,
  shown_intro: null,
  profile: blankProfile,
  ...overrides,
})

const shownText = (text: string, language: string | null = null) => ({ text, language })

const game = (id: number, date: string | null, overrides: Record<string, unknown> = {}) => ({
  ...relation(overrides),
  actors: [],
  voices: [],
  galgame: {
    id,
    origin_title: `game${id}`,
    trans_title: null,
    covers: [],
    nsfw: false,
    release_date: date,
  },
})

const manga = (id: number, date: string | null) => ({
  ...relation(),
  manga: { id, name: `manga${id}`, name_cn: null, covers: [], nsfw: false, publication_date: date },
})

const lists = (galgames: unknown[], mangas: unknown[] = []) =>
  ({
    galgames: { items: galgames },
    light_novels: null,
    mangas: { items: mangas },
  }) as unknown as Parameters<typeof appearancesOf>[0]

const character = {
  intro: 'base',
  trans_intro: null,
  shown_intro: shownText('base'),
  image: null,
  gender: '♀',
  gender_label: '女',
  blood_type: 'O',
  profile: {
    age: null,
    birthday: '9月4日',
    height: '140cm',
    weight: null,
    measurements: null,
    shown: {
      birthday: { month: 9, day: 4 },
      height: 140,
      weight: null,
      measurements: null,
    },
  },
} as unknown as Parameters<typeof viewOf>[0]

describe('appearancesOf', () => {
  it('merges every medium into one list ordered by date', () => {
    const list = appearancesOf(lists([game(2, '2010-01-01')], [manga(1, '2005-01-01')]))
    expect(list.map(item => item.key)).toEqual(['manga:1', 'galgame:2'])
    expect(list[1]?.path).toBe('/galgames/2')
  })
})

describe('pickAppearance', () => {
  const list = appearancesOf(
    lists([game(447, '2014-01-01'), game(448, '2015-01-01')], [manga(3, '2020-01-01')]),
  )

  it('opens on the work the reader came from', () => {
    expect(pickAppearance(list, 'galgame:447')?.key).toBe('galgame:447')
    expect(pickAppearance(list, 'manga:3')?.key).toBe('manga:3')
  })

  it('opens on the latest game even when a newer manga exists', () => {
    expect(pickAppearance(list, null)?.key).toBe('galgame:448')
  })

  it('opens on the latest game when the work is not one the character appears in', () => {
    expect(pickAppearance(list, 'galgame:1')?.key).toBe('galgame:448')
    expect(pickAppearance(list, 'light-novel:447')?.key).toBe('galgame:448')
  })

  it('falls back to the latest work without a game', () => {
    const books = appearancesOf(lists([], [manga(3, '2020-01-01')]))
    expect(pickAppearance(books, null)?.key).toBe('manga:3')
  })

  it('has nothing to open without appearances', () => {
    expect(pickAppearance([], 'galgame:447')).toBeNull()
  })
})

describe('readWork', () => {
  it('reads the work key of every medium', () => {
    expect(readWork({ work: 'galgame:447' })).toBe('galgame:447')
    expect(readWork({ work: 'light-novel:12' })).toBe('light-novel:12')
    expect(readWork({ work: 'manga:3' })).toBe('manga:3')
  })

  it('takes the first of repeated values', () => {
    expect(readWork({ work: ['manga:3', 'galgame:447'] })).toBe('manga:3')
  })

  it('reads nothing when the work is missing or malformed', () => {
    expect(readWork({})).toBeNull()
    for (const work of [
      '',
      'galgame',
      'galgame:',
      'galgame:0',
      'galgame:-1',
      'galgame:1a',
      'game:1',
    ])
      expect(readWork({ work })).toBeNull()
    expect(readWork({ work: 447 })).toBeNull()
    expect(readWork({ work: [null] })).toBeNull()
  })
})

describe('characterPath', () => {
  it('links to the character without a work', () => {
    expect(characterPath(9)).toBe('/characters/9')
    expect(characterPath(9, null)).toBe('/characters/9')
  })

  it('carries the work the link comes from', () => {
    expect(characterPath(9, { kind: 'galgame', id: 447 })).toBe('/characters/9?work=galgame:447')
  })

  it('carries a work the page reads back as that appearance', () => {
    const list = appearancesOf(lists([game(447, '2014-01-01'), game(448, '2015-01-01')]))
    const url = new URL(characterPath(9, list[0]), 'https://example.com')
    const key = readWork(Object.fromEntries(url.searchParams))
    expect(pickAppearance(list, key)?.key).toBe('galgame:447')
  })
})

describe('viewOf', () => {
  it('lets the work override the profile and keeps the rest of the character', () => {
    const list = appearancesOf(
      lists([
        game(1, '2001-01-01', {
          profile: {
            ...blankProfile,
            height: '150cm',
            shown: { ...blankProfile.shown, height: 150 },
          },
        }),
      ]),
    )
    const view = viewOf(character, list, list[0] ?? null)
    expect(view.profile).toMatchObject({
      height: '150cm',
      birthday: '9月4日',
      gender: '♀',
      gender_label: '女',
      shown: { height: 150, birthday: { month: 9, day: 4 } },
    })
  })

  it('takes the gender a work records over that of the character', () => {
    const list = appearancesOf(
      lists([
        game(1, '2001-01-01', { profile: { ...blankProfile, gender: '雄', gender_label: '男' } }),
      ]),
    )
    expect(viewOf(character, list, list[0] ?? null).profile).toMatchObject({
      gender: '雄',
      gender_label: '男',
    })
  })

  it('borrows the intro of the nearest work and says which one', () => {
    const list = appearancesOf(
      lists([
        game(1, '2005-01-01', { shown_intro: shownText('old') }),
        game(2, '2010-01-01'),
        game(3, '2014-01-01', { shown_intro: shownText('new') }),
      ]),
    )
    const view = viewOf(character, list, list[1] ?? null)
    expect(view.intro).toEqual(shownText('old'))
    expect(view.introFrom?.id).toBe(1)
  })

  it('uses the character intro when no work has one', () => {
    const list = appearancesOf(lists([game(1, '2001-01-01')]))
    const view = viewOf(character, list, list[0] ?? null)
    expect(view.intro).toEqual(shownText('base'))
    expect(view.introFrom).toBeNull()
  })

  it('shows the intro the work chose to show, in the language it was chosen in', () => {
    const list = appearancesOf(
      lists([game(1, '2001-01-01', { shown_intro: shownText('zh', 'zh-Hans') })]),
    )
    expect(viewOf(character, list, list[0] ?? null)).toMatchObject({
      intro: shownText('zh', 'zh-Hans'),
      introFrom: null,
    })
  })

  it('falls back to the image of the character with its own rating', () => {
    const limits: ContentLimits = {
      sexual_1_limit: 'JUST_SHOW',
      sexual_2_limit: 'SHOW_WITH_SPOILER',
      violence_1_limit: 'JUST_SHOW',
      violence_2_limit: 'JUST_SHOW',
    }
    const image = (fields: { nsfw: boolean; sexual: number }) => ({
      id: 7,
      src: 'characters/7.webp',
      width: null,
      height: null,
      thumb_hash: null,
      violence: 0,
      ...fields,
    })
    const list = appearancesOf(lists([game(1, '2001-01-01')]))
    const limitOf = (fields: { nsfw: boolean; sexual: number }) => {
      const own = { ...character, image: image(fields) } as Parameters<typeof viewOf>[0]
      return imageLimit(imageSourceSafety(viewOf(own, list, list[0] ?? null).image), limits)
    }
    expect(limitOf({ nsfw: false, sexual: 0 })).toBe('JUST_SHOW')
    expect(limitOf({ nsfw: true, sexual: 0 })).toBe('SHOW_WITH_SPOILER')
    expect(limitOf({ nsfw: false, sexual: 2 })).toBe('SHOW_WITH_SPOILER')
  })
})

describe('readSpoiler', () => {
  it('reads the spoiler level a reader chose and nothing for the default or a malformed value', () => {
    expect(readSpoiler({ spoiler: 'MINOR' })).toBe('MINOR')
    expect(readSpoiler({ spoiler: ['MAJOR', 'MINOR'] })).toBe('MAJOR')
    expect(readSpoiler({ spoiler: 'NONE' })).toBeNull()
    expect(readSpoiler({ spoiler: 'major' })).toBeNull()
    expect(readSpoiler({})).toBeNull()
  })
})

describe('voiceSummary', () => {
  it('counts one person across credited names and shows the most used name', () => {
    const list = [
      { date: '2001', voices: [{ text: '北都南', person_id: 1 }] },
      { date: '2002', voices: [{ text: '北都 南', person_id: 1 }] },
      { date: '2003', voices: [{ text: '北都 南', person_id: 1 }] },
      { date: '2004', voices: [{ text: '千春', person_id: null }] },
    ] as Appearance[]
    expect(voiceSummary(list).map(voice => [voice.text, voice.count])).toEqual([
      ['北都 南', 3],
      ['千春', 1],
    ])
  })
})

describe('galgameCast', () => {
  it('leaves out appearances only the work itself records', () => {
    const rows = [
      { character: { id: 1, name: 'a', image: null }, appearance: { hidden: false, image: null } },
      { character: { id: 2, name: 'b', image: null }, appearance: { hidden: true, image: null } },
    ] as unknown as Parameters<typeof galgameCast>[0]
    expect(galgameCast(rows).map(member => member.id)).toEqual([1])
  })
})
