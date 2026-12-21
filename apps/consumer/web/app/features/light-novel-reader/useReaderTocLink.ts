import { rowOf, type TocRow } from './toc'
import type { ReaderEngine } from './useReaderEngine'
import type { ReaderLocation } from './useReaderLocation'

export function useReaderTocLink(options: {
  engine: ReaderEngine
  location: ReaderLocation
  outline: () => readonly { index: number; title: string }[]
  goTo: (row: TocRow) => void
}) {
  const route = useRoute()
  const router = useRouter()
  const stop = watch(
    () => options.engine.phase.value === 'ready' && options.location.rows.value.length > 0,
    ready => {
      if (!ready) return
      stop()
      const raw = route.query.toc
      if (raw === undefined) return
      const index = typeof raw === 'string' && /^\d+$/.test(raw) ? Number(raw) : -1
      const title = options.outline().find(item => item.index === index)?.title
      const row = title === undefined ? undefined : rowOf(options.location.rows.value, index, title)
      if (row) options.goTo(row)
      void router.replace({ query: { ...route.query, toc: undefined } })
    },
  )
}
