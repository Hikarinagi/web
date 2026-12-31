import { setResponseHeader, type H3Event } from 'h3'
import { fetchBackendData } from '../../utils/backend-api'

const PAGE_SIZE = 20
const POPULAR_PAGES = 10

function pick<T>(items: readonly T[]): T | undefined {
  return items[Math.floor(Math.random() * items.length)]
}

function popularPage() {
  return {
    page: 1 + Math.floor(Math.random() * POPULAR_PAGES),
    page_size: PAGE_SIZE,
    sort_order: 'desc' as const,
  }
}

function safeCover<
  TMedia extends { nsfw: boolean; sexual?: number | null; violence?: number | null },
>(covers: readonly { media: TMedia }[]): TMedia | undefined {
  return covers.find(({ media }) => !media.nsfw && !media.sexual && !media.violence)?.media
}

async function pickGalgame(event: H3Event) {
  const { items } = await fetchBackendData(event, '/api/v3/galgames', {
    query: { ...popularPage(), sort_field: 'views' },
  })
  return pick(
    items.flatMap(item => {
      const cover = safeCover(item.covers)
      if (item.nsfw || !cover) return []
      const title = item.trans_title || item.origin_title
      return [{ kind: 'galgame' as const, title, cover, path: `/galgames/${item.id}` }]
    }),
  )
}

async function pickLightNovel(event: H3Event) {
  const { items } = await fetchBackendData(event, '/api/v3/light-novels', {
    query: { ...popularPage(), sort_field: 'views', has_cover: true },
  })
  return pick(
    items.flatMap(item => {
      const cover = safeCover(item.covers)
      if (item.nsfw || !cover) return []
      const title = item.name_cn || item.name
      return [{ kind: 'light_novel' as const, title, cover, path: `/light-novels/${item.id}` }]
    }),
  )
}

async function pickManga(event: H3Event) {
  const { items } = await fetchBackendData(event, '/api/v3/mangas', {
    query: { ...popularPage(), sort_field: 'heat', readable: true },
  })
  return pick(
    items.flatMap(item => {
      const cover = safeCover(item.covers)
      if (item.nsfw || !cover) return []
      const title = item.name_cn || item.name
      return [{ kind: 'manga' as const, title, cover, path: `/mangas/${item.id}` }]
    }),
  )
}

const handler = async (event: H3Event) => {
  setResponseHeader(event, 'cache-control', 'no-store')
  const source = pick([pickGalgame, pickLightNovel, pickManga]) ?? pickGalgame
  const work = await source(event)
  if (!work) throw createError({ statusCode: 503 })
  return work
}

export type MascotFortuneWork = Awaited<ReturnType<typeof handler>>

export default defineEventHandler(handler)
