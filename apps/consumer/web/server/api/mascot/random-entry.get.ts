import { getQuery, setResponseHeader, type H3Event } from 'h3'
import { fetchBackendData } from '../../utils/backend-api'

export type MascotRandomEntryKind = 'galgame' | 'light_novel' | 'manga'

export interface MascotRandomEntry {
  kind: MascotRandomEntryKind
  id: number
  title: string
  path: string
}

const PAGE_SIZE = 12
const MAX_SAMPLE_PAGE = 50

function shuffleKinds(): MascotRandomEntryKind[] {
  const kinds: MascotRandomEntryKind[] = ['galgame', 'light_novel', 'manga']
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const tmp = kinds[i]!
    kinds[i] = kinds[j]!
    kinds[j] = tmp
  }
  return kinds
}

function pickFromList(
  kind: MascotRandomEntryKind,
  items: ReadonlyArray<{ id: number; title: string }>,
  excludePath: string,
): MascotRandomEntry | null {
  const prefix =
    kind === 'galgame' ? '/galgames' : kind === 'light_novel' ? '/light-novels' : '/mangas'
  const candidates = items
    .map(item => ({
      kind,
      id: item.id,
      title: item.title.trim(),
      path: `${prefix}/${item.id}`,
    }))
    .filter(entry => entry.title.length > 0 && entry.path !== excludePath)

  if (candidates.length === 0) return null
  const picked = candidates[Math.floor(Math.random() * candidates.length)]
  return picked ?? null
}

async function sampleKind(
  event: H3Event,
  kind: MascotRandomEntryKind,
  excludePath: string,
): Promise<MascotRandomEntry | null> {
  if (kind === 'galgame') {
    const first = await fetchBackendData(event, '/api/v3/galgames', {
      query: { page: 1, page_size: PAGE_SIZE },
    })
    const maxPage = Math.min(Math.max(1, first.meta.total_pages || 1), MAX_SAMPLE_PAGE)
    const targetPage = 1 + Math.floor(Math.random() * maxPage)
    const pageData =
      targetPage > 1
        ? await fetchBackendData(event, '/api/v3/galgames', {
            query: { page: targetPage, page_size: PAGE_SIZE },
          })
        : first
    const mapped = pageData.items.map(item => ({
      id: item.id,
      title: item.trans_title || item.origin_title,
    }))
    return (
      pickFromList('galgame', mapped, excludePath) ??
      pickFromList(
        'galgame',
        first.items.map(item => ({
          id: item.id,
          title: item.trans_title || item.origin_title,
        })),
        excludePath,
      )
    )
  }

  if (kind === 'light_novel') {
    const first = await fetchBackendData(event, '/api/v3/light-novels', {
      query: { page: 1, page_size: PAGE_SIZE },
    })
    const maxPage = Math.min(Math.max(1, first.meta.total_pages || 1), MAX_SAMPLE_PAGE)
    const targetPage = 1 + Math.floor(Math.random() * maxPage)
    const pageData =
      targetPage > 1
        ? await fetchBackendData(event, '/api/v3/light-novels', {
            query: { page: targetPage, page_size: PAGE_SIZE },
          })
        : first
    const mapped = pageData.items.map(item => ({
      id: item.id,
      title: item.name_cn || item.name,
    }))
    return (
      pickFromList('light_novel', mapped, excludePath) ??
      pickFromList(
        'light_novel',
        first.items.map(item => ({
          id: item.id,
          title: item.name_cn || item.name,
        })),
        excludePath,
      )
    )
  }

  const first = await fetchBackendData(event, '/api/v3/mangas', {
    query: { page: 1, page_size: PAGE_SIZE },
  })
  const maxPage = Math.min(Math.max(1, first.meta.total_pages || 1), MAX_SAMPLE_PAGE)
  const targetPage = 1 + Math.floor(Math.random() * maxPage)
  const pageData =
    targetPage > 1
      ? await fetchBackendData(event, '/api/v3/mangas', {
          query: { page: targetPage, page_size: PAGE_SIZE },
        })
      : first
  const mapped = pageData.items.map(item => ({
    id: item.id,
    title: item.name_cn || item.name,
  }))
  return (
    pickFromList('manga', mapped, excludePath) ??
    pickFromList(
      'manga',
      first.items.map(item => ({
        id: item.id,
        title: item.name_cn || item.name,
      })),
      excludePath,
    )
  )
}

export default defineEventHandler(async (event): Promise<{ entry: MascotRandomEntry | null }> => {
  setResponseHeader(event, 'cache-control', 'no-store')
  const query = getQuery(event)
  const rawExclude = typeof query.exclude === 'string' ? query.exclude.trim() : ''
  const excludePath = rawExclude.replace(/\/+$/, '')

  for (const kind of shuffleKinds()) {
    try {
      const entry = await sampleKind(event, kind, excludePath)
      if (entry) return { entry }
    } catch {
      continue
    }
  }

  return { entry: null }
})
