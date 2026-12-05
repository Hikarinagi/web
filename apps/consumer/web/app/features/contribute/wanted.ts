import type { ContributePageData } from '~~/server/api/pages/contribute.get'
import type { MessageKey } from '~~/i18n/keys'
import { mangaChapterLabel } from '@hikarinagi/shared'
import { getLightNovelVolumeLabel, getLightNovelVolumeTitle } from '~/utils/media/light-novel'

export type WantedVolume = ContributePageData['volumes'][number]
export type WantedChapter = ContributePageData['chapters'][number]
export type WantedMangaVolume = ContributePageData['manga_volumes'][number]

export const PROJECT_COPY = {
  ENTRY: 'contribute.project.ENTRY',
  TRANSLATION: 'contribute.project.TRANSLATION',
  UPLOAD: 'contribute.project.UPLOAD',
} as const satisfies Record<string, MessageKey>

export function volumeLabel(volume: Parameters<typeof getLightNovelVolumeTitle>[0]) {
  return getLightNovelVolumeLabel(volume) ?? getLightNovelVolumeTitle(volume)
}

export function volumeNote(volume: WantedVolume) {
  return translate('contribute.note.volume', {
    readers: volume.readers,
    volume: volumeLabel({ ...volume.previous, volume_set: volume.volume_set }),
  })
}

export function chapterNote(chapter: WantedChapter) {
  return translate('contribute.note.chapter', {
    readers: chapter.readers,
    chapter: mangaChapterLabel(chapter.previous),
  })
}

export function mangaVolumeNote(volume: WantedMangaVolume) {
  return translate('contribute.note.mangaVolume', { readers: volume.readers })
}
