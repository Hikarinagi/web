import { MANGA_READING_UNIT_NOUN, mangaChapterLabel, mangaReadingUnit } from '@hikarinagi/shared'
import type {
  BookshelfShelfKey,
  SpaceBookshelfItem,
  SpaceMangaShelfItem,
} from '~/features/space/space'
import type { HikariImageSource } from '~/utils/media/image'
import { getLightNovelVolumeLabel } from '~/utils/media/light-novel'

export interface ShelfWork {
  kind: BookshelfShelfKey
  id: number
  to: string
  title: string
  cover: HikariImageSource
  place: string
  detail: string
  read: string | null
  started: boolean
  finished: boolean
  percent: number
  at: string
  onShelf: boolean
}

type Translate = ReturnType<typeof useLocaleText>['t']

const clamp = (value: number) => Math.min(100, Math.max(0, Math.round(value)))

export function mangaWork(item: SpaceMangaShelfItem, t: Translate): ShelfWork {
  const type = item.current_chapter_type
  const unit = type ? MANGA_READING_UNIT_NOUN[mangaReadingUnit(type)] : ''
  const position = type
    ? mangaChapterLabel({
        chapter_type: type,
        chapter_number: item.current_chapter_number,
        volume_number: item.current_volume_number,
        title: item.current_chapter_title,
        ordinal: item.current_chapter_ordinal,
        volume_set: item.current_volume_set,
      })
    : ''
  const chapter = item.is_finished ? item.first_chapter_id : item.current_chapter_id
  return {
    kind: 'manga',
    id: item.manga_id,
    to: `/mangas/${item.manga_id}`,
    title: item.title,
    cover: item.cover,
    place: !chapter
      ? t('space.bookshelf.unreadable')
      : !item.is_started
        ? t('space.bookshelf.notStarted')
        : item.is_finished
          ? t('common.finishedReading')
          : t('space.bookshelf.readTo', { position }),
    detail: !item.total_chapters
      ? ''
      : item.is_latest && !item.is_finished
        ? t('space.bookshelf.latest')
        : t('space.bookshelf.total', { count: item.total_chapters, unit }),
    read: chapter ? `/mangas/${item.manga_id}/read/${chapter}` : null,
    started: item.is_started,
    finished: item.is_finished,
    percent: item.total_chapters
      ? clamp((item.current_chapter_index / item.total_chapters) * 100)
      : 0,
    at: item.last_read,
    onShelf: item.on_shelf,
  }
}

export function novelWork(item: SpaceBookshelfItem, t: Translate): ShelfWork {
  const percent = clamp(item.percentage)
  const position =
    getLightNovelVolumeLabel({
      volume_label: null,
      volume_number: item.current_volume_number,
      volume_set: item.current_volume_set,
    }) || `${percent}%`
  return {
    kind: 'novel',
    id: item.light_novel_id,
    to: `/light-novels/${item.light_novel_id}`,
    title: item.title,
    cover: item.current_volume_cover ?? item.cover,
    place: !item.current_volume_id
      ? t('space.bookshelf.unreadable')
      : !item.is_started
        ? t('space.bookshelf.notStarted')
        : item.is_finished
          ? t('common.finishedReading')
          : t('space.bookshelf.readTo', { position }),
    detail:
      item.is_started && !item.is_finished
        ? `${percent}%`
        : t('common.volume.total', { count: item.total_volumes }),
    read: item.current_volume_id ? `/light-novel-volumes/${item.current_volume_id}/read` : null,
    started: item.is_started,
    finished: item.is_finished,
    percent,
    at: item.last_read,
    onShelf: item.on_shelf,
  }
}

export function shelfWork(item: SpaceMangaShelfItem | SpaceBookshelfItem, t: Translate): ShelfWork {
  return 'manga_id' in item ? mangaWork(item, t) : novelWork(item, t)
}
