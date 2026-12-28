import type { LightNovelVolumeReaderPageData } from '~~/server/api/pages/light-novel-volumes/[id]/reader.get'
import { useLightNovelRate } from '~/features/light-novel/useLightNovelRate'
import { useJoin } from '~/features/shelf/useJoin'
import { useShelf } from '~/features/shelf/useShelf'
import type { ReaderLocation } from './useReaderLocation'

const ASK_AT = 0.1
const PASSED = 0.02

export function useReaderShelf(options: {
  data: () => LightNovelVolumeReaderPageData
  location: ReaderLocation
  settle: () => Promise<unknown> | undefined
}) {
  const { light_novel, reader } = options.data()
  const rate = useLightNovelRate(light_novel.id, reader?.my_rate ?? null)
  const shelf = useShelf({
    kind: 'novel',
    id: light_novel.id,
    rate: rate.rate,
    kept: () => reader?.progress.on_shelf ?? false,
    settle: options.settle,
  })
  const join = useJoin({ kind: 'novel', id: light_novel.id, shelf })
  let start: string | undefined
  let askedAt: number | null = null

  watch(options.location.position, position => {
    if (!position || !options.location.laid.value || !options.data().reader) return
    const { progress } = position
    const place = JSON.stringify(position.sourceLocator)
    start ??= place
    if (askedAt === null) {
      if (progress < ASK_AT || place === start) return
      askedAt = progress
      join.asked.value = true
    } else if (Math.abs(progress - askedAt) > PASSED) {
      join.asked.value = false
    }
  })

  return { rate, shelf, join, ongoing: light_novel.publication_status !== 'COMPLETED' }
}

export type ReaderShelf = ReturnType<typeof useReaderShelf>
