import type { MessageKey } from '~~/i18n/keys'
import type { EditableEntry } from './draft'

type EntryType = EditableEntry['type']
type Property = EditableEntry['statements'][number]['property']

export interface PropertyGroup {
  title: MessageKey
  properties: Property[]
}

const LINKS: PropertyGroup = {
  title: 'common.link',
  properties: ['WEBSITE', 'IDENTIFIER', 'EXTERNAL_LINK'],
}

export const HIDDEN_PROPERTIES: readonly Property[] = ['CHARACTER', 'APPEARANCE']

export const WIDE_PROPERTIES: readonly Property[] = [
  'INCLUDED_GAME',
  'INCLUDED_VOLUME',
  'SERIES',
  'TITLE',
  'RELEASE_STATUS',
  'PUBLICATION_STATUS',
  'PRICE',
  'PLATFORM',
  'LANGUAGE',
  'CHANNEL_CODE',
  'BONUS',
  'SPECIFICATION',
  'INTRO',
  'CHINESE_INTRO',
  'EXTERNAL_LINK',
]

export const PANEL_PROPERTIES: readonly Property[] = ['CREDIT', 'COVER', 'IMAGE', 'SAMPLE_IMAGE']

export const ENTRY_GROUPS: Record<EntryType, PropertyGroup[]> = {
  GAME: [
    {
      title: 'common.title',
      properties: ['TITLE', 'READING', 'CHINESE_TITLE', 'ENGLISH_TITLE', 'ALIAS'],
    },
    { title: 'wiki.group.intro', properties: ['GENRE_TEXT', 'ORIGINAL_INTRO', 'CHINESE_INTRO'] },
    LINKS,
    { title: 'common.credits', properties: ['CREDIT'] },
  ],
  PRODUCT: [
    {
      title: 'wiki.group.release',
      properties: [
        'INCLUDED_GAME',
        'TITLE',
        'RELEASE_DATE',
        'AGE_RATING',
        'RELEASE_STATUS',
        'PRICE',
      ],
    },
    { title: 'wiki.group.spec', properties: ['PLATFORM', 'LANGUAGE', 'SPECIFICATION', 'BONUS'] },
    { title: 'wiki.group.codes', properties: ['JAN', 'PRODUCT_CODE', 'CHANNEL_CODE'] },
    { title: 'common.credits', properties: ['CREDIT'] },
    { title: 'common.cover', properties: ['COVER'] },
  ],
  SERIES: [
    {
      title: 'wiki.group.basic',
      properties: [
        'TITLE',
        'READING',
        'CHINESE_TITLE',
        'ENGLISH_TITLE',
        'ALIAS',
        'MEDIUM',
        'PUBLICATION_STATUS',
        'COVER',
      ],
    },
    { title: 'wiki.group.intro', properties: ['ORIGINAL_INTRO', 'CHINESE_INTRO'] },
    LINKS,
  ],
  VOLUME: [
    {
      title: 'wiki.group.volume',
      properties: [
        'TITLE',
        'VOLUME_NUMBER',
        'ORDER',
        'INTRO',
        'CHINESE_INTRO',
        'SERIES',
        'VOLUME_SET',
      ],
    },
  ],
  VOLUME_SET: [
    {
      title: 'wiki.group.volumeSet',
      properties: ['TITLE', 'EDITION', 'PUBLICATION_STATUS', 'VOLUME_COUNT', 'TRIM_SIZE', 'SERIES'],
    },
    { title: 'common.credits', properties: ['CREDIT'] },
  ],
  BOOK: [
    {
      title: 'wiki.group.book',
      properties: ['INCLUDED_VOLUME', 'TITLE', 'READING', 'BOOK_FORMAT', 'ISBN', 'JAN'],
    },
    {
      title: 'wiki.group.sale',
      properties: ['RELEASE_DATE', 'AGE_RATING', 'RELEASE_STATUS', 'PRICE'],
    },
    { title: 'wiki.group.spec', properties: ['PAGE_COUNT', 'TRIM_SIZE', 'BONUS'] },
    { title: 'common.link', properties: ['EXTERNAL_LINK'] },
    { title: 'wiki.group.seriesCredits', properties: ['CREDIT'] },
    { title: 'common.cover', properties: ['COVER'] },
  ],
  PERSON: [
    {
      title: 'wiki.group.basic',
      properties: ['NAME', 'GENDER', 'BIRTH_DATE', 'DEATH_DATE', 'INTRO', 'MEMBER'],
    },
    LINKS,
    { title: 'common.avatar', properties: ['IMAGE'] },
  ],
  ORGANIZATION: [
    {
      title: 'wiki.group.basic',
      properties: [
        'NAME',
        'ORGANIZATION_TYPE',
        'LOCATION',
        'FOUNDED_DATE',
        'END_DATE',
        'INTRO',
        'PARENT',
        'MEMBER',
      ],
    },
    LINKS,
    { title: 'wiki.group.logo', properties: ['IMAGE'] },
  ],
  CHARACTER: [
    { title: 'common.name', properties: ['NAME'] },
    {
      title: 'wiki.group.profile',
      properties: [
        'OFFICIAL_INTRO',
        'GENDER',
        'BIRTHDAY',
        'HEIGHT',
        'WEIGHT',
        'MEASUREMENTS',
        'BLOOD_TYPE',
      ],
    },
    { title: 'wiki.group.characterRelations', properties: ['CHARACTER_RELATION'] },
    { title: 'common.link', properties: ['EXTERNAL_LINK'] },
    { title: 'wiki.group.portrait', properties: ['IMAGE'] },
  ],
  APPEARANCE: [
    {
      title: 'wiki.group.appearance',
      properties: ['WORK', 'NAME', 'CREDIT', 'CAST_ROLE', 'PROTAGONIST', 'CAPTURABLE', 'ORDER'],
    },
    {
      title: 'wiki.group.overrides',
      properties: [
        'OFFICIAL_INTRO',
        'GENDER',
        'AGE',
        'BIRTHDAY',
        'HEIGHT',
        'WEIGHT',
        'MEASUREMENTS',
        'BLOOD_TYPE',
        'SITE_GROUP',
      ],
    },
    { title: 'wiki.group.workPortrait', properties: ['IMAGE'] },
  ],
  FORM: [
    { title: 'wiki.group.form', properties: ['NAME', 'CREDIT', 'OFFICIAL_INTRO'] },
    {
      title: 'common.profile',
      properties: ['GENDER', 'AGE', 'BIRTHDAY', 'HEIGHT', 'WEIGHT', 'MEASUREMENTS', 'BLOOD_TYPE'],
    },
    { title: 'common.link', properties: ['EXTERNAL_LINK'] },
    { title: 'wiki.group.portrait', properties: ['IMAGE'] },
  ],
}

export function groupsOf(
  type: EntryType,
  defined: readonly Property[],
  elsewhere: readonly Property[] = [],
): PropertyGroup[] {
  const shown = defined.filter(item => !elsewhere.includes(item))
  const groups = ENTRY_GROUPS[type]
    .map(group => ({
      ...group,
      properties: group.properties.filter(item => shown.includes(item)),
    }))
    .filter(group => group.properties.length)
  const placed = new Set(groups.flatMap(group => group.properties))
  const rest = shown.filter(item => !placed.has(item) && !HIDDEN_PROPERTIES.includes(item))
  return rest.length ? [...groups, { title: 'common.other', properties: rest }] : groups
}
