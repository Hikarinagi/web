import type {
  BookshelfShelfKey,
  BookshelfViewKey,
  SpaceBookshelfPage,
  SpaceMangaShelfPage,
} from '~/features/space/space'

interface ListQuery {
  page: number
  page_size: number
  search?: string
}

export function listShelf(
  kind: BookshelfShelfKey,
  status: BookshelfViewKey,
  query: ListQuery,
): Promise<SpaceBookshelfPage | SpaceMangaShelfPage> {
  return kind === 'manga'
    ? hikariRequest('/api/v3/reader/me/manga/shelf', { query: { ...query, status } })
    : hikariRequest('/api/v3/reader/me/shelf', { query: { ...query, status } })
}

export function listHistory(
  kind: BookshelfShelfKey,
  query: ListQuery,
): Promise<SpaceBookshelfPage | SpaceMangaShelfPage> {
  return kind === 'manga'
    ? hikariRequest('/api/v3/reader/me/manga/history', { query })
    : hikariRequest('/api/v3/reader/me/history', { query })
}

export function addToShelf(kind: BookshelfShelfKey, id: number, status_private?: boolean) {
  return kind === 'manga'
    ? hikariRequest<'/api/v3/reader/me/manga/shelf/{manga_id}', 'put'>(
        '/api/v3/reader/me/manga/shelf/{manga_id}',
        { method: 'put', path: { manga_id: id }, body: { status_private } },
      )
    : hikariRequest<'/api/v3/reader/me/shelf/{light_novel_id}', 'put'>(
        '/api/v3/reader/me/shelf/{light_novel_id}',
        { method: 'put', path: { light_novel_id: id }, body: { status_private } },
      )
}

export async function hearsUpdates(kind: BookshelfShelfKey) {
  const setting =
    kind === 'manga'
      ? await hikariRequest('/api/v3/reader/me/manga/notification', { toast: false })
      : await hikariRequest('/api/v3/reader/me/novel/notification', { toast: false })
  return (
    setting.enabled &&
    (setting.on_progress || (setting.on_status && setting.statuses.includes('GOING')))
  )
}

export function removeFromShelf(kind: BookshelfShelfKey, id: number) {
  return kind === 'manga'
    ? hikariRequest<'/api/v3/reader/me/manga/shelf/{manga_id}', 'delete'>(
        '/api/v3/reader/me/manga/shelf/{manga_id}',
        { method: 'delete', path: { manga_id: id } },
      )
    : hikariRequest<'/api/v3/reader/me/shelf/{light_novel_id}', 'delete'>(
        '/api/v3/reader/me/shelf/{light_novel_id}',
        { method: 'delete', path: { light_novel_id: id } },
      )
}

export function removeFromHistory(kind: BookshelfShelfKey, id: number) {
  return kind === 'manga'
    ? hikariRequest<'/api/v3/reader/me/manga/history/{manga_id}', 'delete'>(
        '/api/v3/reader/me/manga/history/{manga_id}',
        { method: 'delete', path: { manga_id: id } },
      )
    : hikariRequest<'/api/v3/reader/me/history/{light_novel_id}', 'delete'>(
        '/api/v3/reader/me/history/{light_novel_id}',
        { method: 'delete', path: { light_novel_id: id } },
      )
}
