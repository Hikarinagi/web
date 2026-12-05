import type { MessageKey } from '~~/i18n/keys'

export const SOURCE_NAME: Record<string, MessageKey> = {
  JPRO: 'creator.source.JPRO',
  PUBLISHER: 'creator.source.PUBLISHER',
  MOEPEDIA: 'creator.source.MOEPEDIA',
  OFFICIAL_PAGE: 'creator.source.OFFICIAL_PAGE',
  BRAND_LIST: 'creator.source.BRAND_LIST',
  STEAM: 'creator.source.STEAM',
  DLSITE: 'creator.source.DLSITE',
  VNDB: 'creator.source.VNDB',
  BANGUMI: 'creator.source.BANGUMI',
  OPENBD: 'creator.source.OPENBD',
  NDL: 'creator.source.NDL',
}

export const SOURCE_FIELD_LABEL: Record<string, MessageKey> = {
  title: 'creator.sourceField.title',
  volume: 'creator.sourceField.volume',
  label: 'creator.sourceField.label',
  author: 'creator.sourceField.author',
  staff: 'creator.sourceField.staff',
  publisher: 'creator.sourceField.publisher',
  brand: 'creator.sourceField.brand',
  date: 'creator.sourceField.date',
  isbn: 'creator.sourceField.isbn',
  jan: 'creator.sourceField.jan',
  ndc: 'creator.sourceField.ndc',
  platforms: 'creator.sourceField.platforms',
  price: 'creator.sourceField.price',
  cover: 'creator.sourceField.cover',
  homepage: 'creator.sourceField.homepage',
}

export const SECTION_DOWNSTREAM: Record<string, string> = {
  GALGAME: 'VNDB',
  LIGHT_NOVEL: 'BANGUMI',
  MANGA: 'BANGUMI',
}
