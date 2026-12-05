export const ENTITY_CARD_TYPES = [
  'galgame',
  'light_novel',
  'light_novel_volume',
  'manga',
  'person',
  'producer',
  'character',
  'article',
  'post',
  'galgame_rate',
  'light_novel_rate',
  'manga_rate',
  'lottery',
] as const

export type EntityCardType = (typeof ENTITY_CARD_TYPES)[number]
