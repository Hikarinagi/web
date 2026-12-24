import type {
  BookshelfShelfKey,
  SpaceBookshelfPage,
  SpaceMangaShelfPage,
} from '~/features/space/space'
import { onAuthChange } from '~/utils/auth-cleanup'

export const RECENT_SIZE = 3
export const FRESH_MS = 60_000
export const WAIT_MS = 600

interface RecentPages {
  novel: SpaceBookshelfPage
  manga: SpaceMangaShelfPage
}

interface Snapshot<K extends BookshelfShelfKey> {
  user: number
  at: number
  page: RecentPages[K]
}

const pending = new Map<string, Promise<void>>()
const keyOf = (kind: BookshelfShelfKey) => `hikari:recent-${kind}`

export function readRecent<K extends BookshelfShelfKey>(kind: K, user: number): Snapshot<K> | null {
  try {
    const saved = JSON.parse(localStorage.getItem(keyOf(kind)) ?? 'null') as Snapshot<K> | null
    return saved?.user === user && Array.isArray(saved.page?.items) ? saved : null
  } catch {
    return null
  }
}

function save<K extends BookshelfShelfKey>(kind: K, snapshot: Snapshot<K>) {
  try {
    localStorage.setItem(keyOf(kind), JSON.stringify(snapshot))
  } catch {}
}

async function load(kind: BookshelfShelfKey, user: number, current: () => boolean) {
  const query = { page: 1, page_size: RECENT_SIZE, status: 'reading' as const }
  const at = Date.now()
  if (kind === 'manga') {
    const page = await hikariRequest('/api/v3/reader/me/manga/reading', { query, toast: false })
    if (current()) save('manga', { user, at, page })
  } else {
    const page = await hikariRequest('/api/v3/reader/me/reading', { query, toast: false })
    if (current()) save('novel', { user, at, page })
  }
}

function request(kind: BookshelfShelfKey, user: number) {
  const key = `${kind}:${user}`
  const running = pending.get(key)
  if (running) return running
  const started: Promise<void> = load(kind, user, () => pending.get(key) === started)
    .catch(() => {})
    .finally(() => {
      if (pending.get(key) === started) pending.delete(key)
    })
  pending.set(key, started)
  return started
}

export async function prepareRecent(kind: BookshelfShelfKey, user: number, missing = false) {
  const saved = readRecent(kind, user)
  if (saved && (missing || Date.now() - saved.at < FRESH_MS)) return
  const answer = request(kind, user)
  if (saved?.at) return
  await Promise.race([answer, new Promise<void>(done => setTimeout(done, WAIT_MS))])
}

export function outdateRecent(kind: BookshelfShelfKey) {
  try {
    const saved = JSON.parse(localStorage.getItem(keyOf(kind)) ?? 'null') as object | null
    if (saved) localStorage.setItem(keyOf(kind), JSON.stringify({ ...saved, at: 0 }))
  } catch {}
}

if (import.meta.client) {
  onAuthChange(() => {
    pending.clear()
    for (const kind of ['novel', 'manga'] as const) {
      try {
        localStorage.removeItem(keyOf(kind))
      } catch {}
    }
  })
}
