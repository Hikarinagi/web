import { describe, expect, it } from 'vitest'
import { mangaEntry, novelEntry } from '../../../app/features/shelf/entry'
import type { SpaceBookshelfItem, SpaceMangaShelfItem } from '../../../app/features/space/space'

const manga = (part: Partial<SpaceMangaShelfItem>) =>
  mangaEntry({
    manga_id: 550,
    title: '学生会也有洞！',
    cover: null,
    current_chapter_id: 14440,
    current_chapter_type: 'SERIALIZATION',
    current_chapter_number: '04',
    current_volume_number: null,
    current_chapter_title: null,
    current_volume_set: null,
    current_chapter_ordinal: 1,
    current_chapter_index: 4,
    total_chapters: 194,
    is_latest: false,
    ...part,
  } as SpaceMangaShelfItem)

describe('shelf/entry', () => {
  it('opens a manga at the chapter it was left at and says how far that is', () => {
    expect(manga({})).toMatchObject({
      to: '/mangas/550/read/14440',
      position: '第 4 话',
      note: '共 194 话',
      percent: 2,
    })
  })

  it('says a manga is up to date instead of repeating its length', () => {
    expect(manga({ current_chapter_index: 57, total_chapters: 57, is_latest: true })).toMatchObject(
      { note: '已是最新', percent: 100 },
    )
  })

  it('keeps an empty bar when the length of a manga is not known yet', () => {
    expect(manga({ current_chapter_index: 0, total_chapters: 0 }).percent).toBe(0)
  })

  it('leads to the page of a manga that has nothing to read here', () => {
    expect(manga({ current_chapter_id: null, current_chapter_type: null })).toMatchObject({
      to: '/mangas/550',
      position: '',
    })
  })

  it('opens a novel in the volume being read, by its number or else by its title', () => {
    const novel = {
      light_novel_id: 262,
      title: '败犬女主太多了！',
      cover: null,
      current_volume_cover: null,
      current_volume_id: 2830,
      current_volume_number: 1,
      current_volume_title: null,
      current_volume_set: null,
      percentage: 4.64,
    } as SpaceBookshelfItem
    expect(novelEntry(novel)).toMatchObject({
      to: '/light-novel-volumes/2830/read',
      position: '第 1 卷',
      note: '已读 5%',
      percent: 5,
    })
    expect(
      novelEntry({ ...novel, current_volume_number: null, current_volume_title: '短篇集' })
        .position,
    ).toBe('短篇集')
  })
})
