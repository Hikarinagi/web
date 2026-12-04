import { DEFAULT_LOCALE, SHARED_MESSAGES } from './locales'

type CodeLabels = (typeof SHARED_MESSAGES)[typeof DEFAULT_LOCALE]['code']

export type CodeFamily = keyof CodeLabels

export type CodeOf<F extends CodeFamily> = keyof CodeLabels[F] & string

export const PROPERTY_CODE_FAMILY: Readonly<Partial<Record<string, CodeFamily>>> = {
  PLATFORM: 'platform',
  LANGUAGE: 'language',
  RELEASE_STATUS: 'releaseStatus',
  AGE_RATING: 'ageRating',
  CHANNEL_CODE: 'channel',
  CREDIT: 'creditRole',
  INCLUDED_GAME: 'versionKind',
  GAME_RELATION: 'gameRelation',
  SERIES_RELATION: 'seriesRelation',
  CHARACTER_RELATION: 'characterRelation',
  MEDIUM: 'medium',
  PUBLICATION_STATUS: 'publicationStatus',
  BOOK_FORMAT: 'bookFormat',
  EDITION: 'volumeSetEdition',
  ORGANIZATION_TYPE: 'organizationType',
  CAST_ROLE: 'castRole',
  PROTAGONIST: 'yesNo',
  CAPTURABLE: 'yesNo',
  EXTERNAL_LINK: 'externalLink',
  WEBSITE: 'website',
  IDENTIFIER: 'identifier',
}

export function codesOf<F extends CodeFamily>(family: F): CodeOf<F>[] {
  return Object.keys(SHARED_MESSAGES[DEFAULT_LOCALE].code[family]) as CodeOf<F>[]
}
