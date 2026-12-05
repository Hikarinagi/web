import type { MessageKey } from '~~/i18n/keys'

export const NOVEL_WAYS: { label: MessageKey; text: MessageKey }[] = [
  { label: 'common.uploadEpub', text: 'contribute.ways.epub' },
  { label: 'common.projectMode.ENTRY', text: 'contribute.ways.entry' },
  { label: 'common.projectMode.TRANSLATION', text: 'contribute.ways.translation' },
]

export const MANGA_WAYS: { label: MessageKey; text: MessageKey }[] = [
  { label: 'common.upload', text: 'contribute.ways.upload' },
  { label: 'common.projectMode.TRANSLATION', text: 'contribute.ways.mangaTranslation' },
]

export const MANGA_START: MessageKey = 'contribute.ways.mangaStart'
