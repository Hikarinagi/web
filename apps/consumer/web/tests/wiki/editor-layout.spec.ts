import { describe, expect, it } from 'vitest'
import { groupsOf } from '~/features/wiki/editor/layout'

describe('groupsOf', () => {
  it('places every defined property, putting the ones without a group last', () => {
    const groups = groupsOf('PERSON', ['NAME', 'WEBSITE', 'GENDER', 'ALIAS'])
    expect(groups).toEqual([
      { title: 'wiki.group.basic', properties: ['NAME', 'GENDER'] },
      { title: 'common.link', properties: ['WEBSITE'] },
      { title: 'common.other', properties: ['ALIAS'] },
    ])
  })

  it('edits the credits of a game, its developer among them, as its own section', () => {
    expect(groupsOf('GAME', ['TITLE', 'CREDIT'])).toEqual([
      { title: 'common.title', properties: ['TITLE'] },
      { title: 'common.credits', properties: ['CREDIT'] },
    ])
  })

  it('puts the Chinese introduction of a volume right after the original one', () => {
    expect(groupsOf('VOLUME', ['CHINESE_INTRO', 'SERIES', 'INTRO', 'TITLE'])).toEqual([
      {
        title: 'wiki.group.volume',
        properties: ['TITLE', 'INTRO', 'CHINESE_INTRO', 'SERIES'],
      },
    ])
  })

  it('keeps the properties the system maintains out of the form', () => {
    const groups = groupsOf('APPEARANCE', ['WORK', 'CHARACTER', 'NAME'])
    expect(groups.flatMap(group => group.properties)).toEqual(['WORK', 'NAME'])
    expect(groupsOf('FORM', ['APPEARANCE', 'NAME']).flatMap(group => group.properties)).toEqual([
      'NAME',
    ])
  })
})
