import type { MessageKey } from '~~/i18n/keys'

export type MangaReaderMode = 'paged' | 'scroll'
export type MangaReaderLayout = 'single' | 'double' | 'auto'
export type MangaReaderFit = 'screen' | 'width' | 'height' | 'original'
export type MangaReaderBackground = 'black' | 'white' | 'system'
export type MangaReaderDirection = 'rtl' | 'ltr'

export interface MangaReaderSettings {
  layout: MangaReaderLayout
  cover_alone: boolean
  fit: MangaReaderFit
  background: MangaReaderBackground
  show_page_number: boolean
  page_animation: boolean
  tap_sides: boolean
}

export const MANGA_READER_SETTINGS_KEY = 'hikari-manga-reader-settings'
export const MANGA_READER_MODES_KEY = 'hikari-manga-reader-modes'
export const MANGA_READER_DIRECTIONS_KEY = 'hikari-manga-reader-directions'

export const MANGA_READER_DEFAULT_SETTINGS: MangaReaderSettings = {
  layout: 'auto',
  cover_alone: true,
  fit: 'screen',
  background: 'black',
  show_page_number: true,
  page_animation: true,
  tap_sides: true,
}

export const MANGA_READER_MODE_OPTIONS: { value: MangaReaderMode; label: MessageKey }[] = [
  { value: 'paged', label: 'common.reader.paged' },
  { value: 'scroll', label: 'manga.reader.scroll' },
]

export const MANGA_READER_DIRECTION_OPTIONS: {
  value: MangaReaderDirection
  label: MessageKey
}[] = [
  { value: 'rtl', label: 'code.mangaReadingMode.PAGED_RTL' },
  { value: 'ltr', label: 'code.mangaReadingMode.PAGED_LTR' },
]

export const MANGA_READER_LAYOUT_OPTIONS: { value: MangaReaderLayout; label: MessageKey }[] = [
  { value: 'single', label: 'common.reader.single' },
  { value: 'double', label: 'common.reader.double' },
  { value: 'auto', label: 'common.auto' },
]

export const MANGA_READER_FIT_OPTIONS: { value: MangaReaderFit; label: MessageKey }[] = [
  { value: 'screen', label: 'manga.reader.settings.fits.screen' },
  { value: 'width', label: 'manga.reader.settings.fits.width' },
  { value: 'height', label: 'manga.reader.settings.fits.height' },
  { value: 'original', label: 'manga.reader.settings.fits.original' },
]

export const MANGA_READER_BACKGROUND_OPTIONS: {
  value: MangaReaderBackground
  label: MessageKey
}[] = [
  { value: 'black', label: 'manga.reader.settings.backgrounds.black' },
  { value: 'white', label: 'manga.reader.settings.backgrounds.white' },
  { value: 'system', label: 'manga.reader.settings.backgrounds.system' },
]
