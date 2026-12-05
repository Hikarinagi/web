import type { MessageKey } from '~~/i18n/keys'

export const CATALOG_PAGE_SIZE = 24

export const CATALOG_SORTS = [
  { value: 'recent', label: 'manga.catalog.sort.recent' },
  { value: 'views', label: 'common.popular' },
  { value: 'publication', label: 'manga.catalog.sort.publication' },
] as const satisfies ReadonlyArray<{ value: string; label: MessageKey }>

export type CatalogSort = (typeof CATALOG_SORTS)[number]['value']

export interface CatalogMasthead {
  eyebrow: MessageKey
  name: string
  sub: string | null
  image: { src: string; width: number | null; height: number | null } | null
  shape: 'square' | 'circle'
  meta: string[]
  established: string | null
  website: string | null
}

export const MANGA_STAFF_CATALOGS = {
  author: { role: 'AUTHOR', eyebrow: 'common.author' },
  artist: { role: 'ART', eyebrow: 'manga.catalog.staff.artist' },
  original: { role: 'ORIGINAL_CREATOR', eyebrow: 'manga.catalog.staff.original' },
  script: { role: 'SCRIPT', eyebrow: 'manga.catalog.staff.script' },
  illustrator: { role: 'ILLUSTRATION', eyebrow: 'common.illustration' },
  'character-design': { role: 'CHARACTER_DESIGN', eyebrow: 'manga.catalog.staff.characterDesign' },
} as const satisfies Record<string, { role: string; eyebrow: MessageKey }>

export type MangaStaffCatalogSlug = keyof typeof MANGA_STAFF_CATALOGS
