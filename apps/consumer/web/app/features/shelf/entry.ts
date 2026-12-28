import { MANGA_READING_UNIT_NOUN, mangaChapterLabel, mangaReadingUnit } from '@hikarinagi/shared'
import type { SpaceBookshelfItem, SpaceMangaShelfItem } from '~/features/space/space'
import type { HikariImageSource } from '~/utils/media/image'
import { getLightNovelVolumeLabel } from '~/utils/media/light-novel'

export interface ShelfEntry {
  id: number
  to: string
  title: string
  cover: HikariImageSource
  position: string
  note: string
  percent: number
}

const clamp = (value: number) => Math.min(100, Math.max(0, Math.round(value)))

export function mangaEntry(item: SpaceMangaShelfItem): ShelfEntry {
  const type = item.current_chapter_type
  return {
    id: item.manga_id,
    to: item.current_chapter_id
      ? `/mangas/${item.manga_id}/read/${item.current_chapter_id}`
      : `/mangas/${item.manga_id}`,
    title: item.title,
    cover: item.cover,
    position: type
      ? mangaChapterLabel({
          chapter_type: type,
          chapter_number: item.current_chapter_number,
          volume_number: item.current_volume_number,
          title: item.current_chapter_title,
          ordinal: item.current_chapter_ordinal,
          volume_set: item.current_volume_set,
        })
      : '',
    note: item.is_latest
      ? translate('space.bookshelf.latest')
      : translate('layout.nav.shelf.total', {
          count: item.total_chapters,
          unit: type ? MANGA_READING_UNIT_NOUN[mangaReadingUnit(type)] : '',
        }),
    percent: item.total_chapters
      ? clamp((item.current_chapter_index / item.total_chapters) * 100)
      : 0,
  }
}

export function novelEntry(item: SpaceBookshelfItem): ShelfEntry {
  const percent = clamp(item.percentage)
  return {
    id: item.light_novel_id,
    to: item.current_volume_id
      ? `/light-novel-volumes/${item.current_volume_id}/read`
      : `/light-novels/${item.light_novel_id}`,
    title: item.title,
    cover: item.current_volume_cover ?? item.cover,
    position:
      getLightNovelVolumeLabel({
        volume_label: null,
        volume_number: item.current_volume_number,
        volume_set: item.current_volume_set,
      }) ??
      item.current_volume_title ??
      '',
    note: translate('layout.nav.shelf.percent', { percent }),
    percent,
  }
}
