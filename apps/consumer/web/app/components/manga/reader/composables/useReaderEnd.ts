import { mangaChapterLabel } from '@hikarinagi/shared'
import type { MangaReadPageData } from '~~/server/api/pages/mangas/reader/[id]/[chapterId].get'
import { useMangaRate } from '~/features/manga/useMangaRate'
import { useJoin } from '~/features/shelf/useJoin'
import { useShelf } from '~/features/shelf/useShelf'
import type { useReaderItems } from './useReaderItems'

const ASK_CHAPTERS = 3

export function useReaderEnd(
  data: () => MangaReadPageData,
  items: ReturnType<typeof useReaderItems>,
  settle: () => Promise<unknown> | undefined,
) {
  const auth = useAuthStore()
  const manga = computed(() => data().manifest.manga)
  const rate = useMangaRate(manga.value.id, data().my_rate)

  const shelf = useShelf({
    kind: 'manga',
    id: manga.value.id,
    rate: rate.rate,
    kept: () => data().progress?.on_shelf ?? false,
    settle,
  })
  const join = useJoin({ kind: 'manga', id: manga.value.id, shelf })
  const earlier = (data().progress?.read_chapter_ids ?? []).filter(
    id => id !== data().manifest.chapter.id,
  )
  join.asked.value = auth.isAuthenticated && earlier.length < ASK_CHAPTERS

  const props = computed(() => {
    const manifest = data().manifest
    return {
      mangaId: manga.value.id,
      mangaTitle: manga.value.name_cn || manga.value.name,
      unit: items.unit.value,
      noun: items.noun.value,
      label: items.label.value,
      nextLabel: manifest.next_chapter ? mangaChapterLabel(manifest.next_chapter) : null,
      nextLocked: manifest.next_chapter_locked,
      hasPrevious: !!manifest.prev_chapter,
      serializing: items.serializing.value,
      continueChapters: items.continueChapters.value,
      shelf,
      join,
      hidden: rate.statusPrivate.value,
      saving: rate.pending.value,
    }
  })

  const events = {
    next: () => items.openSibling('next'),
    previous: () => items.openSibling('previous'),
    continueChapters: items.openChapters,
    hide: (value: boolean) => void rate.setPrivacy(value).catch(() => {}),
  }

  return { props, events, shelf }
}
