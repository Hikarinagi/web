import type { MangaPageData } from '~~/server/api/pages/mangas/[id].get'
import { translate } from '~/utils/i18n'
import { topVotedMedia } from './image'

type MangaDetail = MangaPageData['manga']
type MangaCover = MangaDetail['covers'][number]['media']

export function getMangaTitle(manga: MangaDetail) {
  return manga.name_cn || manga.name
}

export function getMangaCover(manga: MangaDetail): MangaCover | null {
  return topVotedMedia(manga.covers)
}

type MangaVolumeNumber = { volume_label?: string | null; volume_number?: number | null }

export function getMangaVolumeLabel(volume: MangaVolumeNumber, t: typeof translate = translate) {
  const label = volume.volume_label?.trim() || null
  if (label && !/^\d+(\.\d+)?$/.test(label)) return label
  const number = label ?? volume.volume_number
  return number != null ? t('common.volumeNumber', { number }) : null
}

export function getMangaVolumeTitle(
  volume: MangaVolumeNumber & { name?: string | null; name_cn?: string | null },
  t: typeof translate = translate,
) {
  return (
    volume.name_cn || volume.name || getMangaVolumeLabel(volume, t) || t('common.volume.untitled')
  )
}
