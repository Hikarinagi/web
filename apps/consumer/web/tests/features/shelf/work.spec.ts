import { describe, expect, it } from 'vitest'
import { mangaWork, novelWork, shelfWork } from '~/features/shelf/work'
import type { SpaceBookshelfItem, SpaceMangaShelfItem } from '~/features/space/space'

const { t } = useLocaleText()

const mangaItem = (part: Partial<SpaceMangaShelfItem> = {}) =>
  ({
    manga_id: 3,
    title: '灌篮高手',
    cover: null,
    author: '井上雄彦',
    serial_status: 'FINISHED',
    my_status: null,
    on_shelf: false,
    total_chapters: 24,
    current_chapter_id: 163741,
    current_chapter_type: 'VOLUME',
    current_chapter_number: null,
    current_volume_number: 3,
    current_chapter_title: null,
    current_volume_set: null,
    current_chapter_ordinal: 1,
    current_chapter_index: 3,
    first_chapter_id: 163739,
    is_started: true,
    is_latest: false,
    is_finished: false,
    last_read: '2026-12-20T00:00:00.000Z',
    ...part,
  }) as SpaceMangaShelfItem

const novelItem = (part: Partial<SpaceBookshelfItem> = {}) =>
  ({
    light_novel_id: 3,
    title: '凉宫春日的忧郁',
    cover: null,
    author: '谷川流',
    my_status: null,
    on_shelf: false,
    total_volumes: 11,
    current_volume_id: 12,
    current_volume_number: 2,
    current_volume_title: '涼宮ハルヒの溜息',
    current_volume_set: null,
    current_volume_cover: null,
    percentage: 40,
    current_chapter_title: null,
    is_started: true,
    is_finished: false,
    last_read: '2026-12-20T00:00:00.000Z',
    ...part,
  }) as SpaceBookshelfItem

describe('a manga on the shelf or in the history', () => {
  it('says where reading stopped and opens there', () => {
    expect(mangaWork(mangaItem(), t)).toMatchObject({
      to: '/mangas/3',
      read: '/mangas/3/read/163741',
      place: '读到 第 3 卷',
      detail: '共 24 卷',
      percent: 13,
    })
  })

  it('names the set of a volume read in another set and leaves a volume of the original bare', () => {
    const place = (set: SpaceMangaShelfItem['current_volume_set']) =>
      mangaWork(mangaItem({ current_volume_set: set }), t).place
    expect(place({ id: 70, name: '完全版', original: false })).toBe('读到 完全版 第 3 卷')
    expect(place({ id: 69, name: 'ジャンプコミックス', original: true })).toBe('读到 第 3 卷')
  })

  it('opens a planned manga at its first item and says it was not started', () => {
    expect(
      mangaWork(
        mangaItem({ is_started: false, current_chapter_id: 163739, current_chapter_index: 0 }),
        t,
      ),
    ).toMatchObject({ place: '未开始', read: '/mangas/3/read/163739', percent: 0, started: false })
  })

  it('starts a finished manga over instead of reopening its last item', () => {
    expect(mangaWork(mangaItem({ is_finished: true, is_latest: true }), t)).toMatchObject({
      place: '已读完',
      read: '/mangas/3/read/163739',
    })
  })

  it('says there is nothing to read when the site carries no chapter', () => {
    expect(
      mangaWork(
        mangaItem({
          is_started: false,
          current_chapter_id: null,
          current_chapter_type: null,
          first_chapter_id: null,
          total_chapters: 0,
        }),
        t,
      ),
    ).toMatchObject({ place: '站内暂无可读内容', read: null, detail: '', percent: 0 })
  })

  it('says a running manga is caught up instead of repeating its length', () => {
    expect(mangaWork(mangaItem({ is_latest: true }), t).detail).toBe('已是最新')
  })
})

describe('a light novel on the shelf or in the history', () => {
  it('names the set of a volume read in another set and leaves a volume of the original bare', () => {
    const place = (set: SpaceBookshelfItem['current_volume_set']) =>
      novelWork(novelItem({ current_volume_set: set }), t).place
    expect(place({ id: 61, name: '新装版', original: false })).toBe('读到 新装版 第 2 卷')
    expect(place({ id: 60, name: '角川スニーカー文庫', original: true })).toBe('读到 第 2 卷')
    expect(place(null)).toBe('读到 第 2 卷')
  })

  it('falls back to how much was read when the volume carries no number', () => {
    expect(novelWork(novelItem({ current_volume_number: null }), t).place).toBe('读到 40%')
  })

  it('opens the volume being read, and nothing when no volume can be read here', () => {
    expect(novelWork(novelItem(), t).read).toBe('/light-novel-volumes/12/read')
    expect(novelWork(novelItem({ current_volume_id: null, is_started: false }), t)).toMatchObject({
      read: null,
      place: '站内暂无可读内容',
      to: '/light-novels/3',
    })
  })
})

it('tells the two kinds apart by the row itself', () => {
  expect(shelfWork(mangaItem(), t).kind).toBe('manga')
  expect(shelfWork(novelItem(), t).kind).toBe('novel')
})
