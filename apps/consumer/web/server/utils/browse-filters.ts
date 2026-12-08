import type { TagFilterGroup } from '~/features/browse/filter'
import { normalizeTagGroups } from '~/features/browse/tag-groups'
import { isBackendApiError } from './backend-api'
import { mergedIntoOf } from './page-bff'

export interface FilterLabel {
  id: number
  name: string
}

export async function readFilterLabels(
  ids: number[],
  fetcher: (id: number) => Promise<FilterLabel>,
) {
  const moved = new Map<number, number | null>()
  const rows = await Promise.all(
    [...new Set(ids)]
      .filter(id => Number.isInteger(id) && id > 0)
      .slice(0, 50)
      .map(id =>
        fetcher(id).then(
          entity => ({ id: entity.id, name: entity.name }),
          (error: unknown) => {
            if (isBackendApiError(error) && error.status === 404) moved.set(id, mergedIntoOf(error))
            return null
          },
        ),
      ),
  )
  return { labels: rows.filter((row): row is FilterLabel => !!row), moved }
}

export function followIds(ids: number[], moved: Map<number, number | null>): number[] {
  return [...new Set(ids.flatMap(id => (moved.has(id) ? (moved.get(id) ?? []) : [id])))]
}

export function followTags(
  groups: TagFilterGroup[],
  moved: Map<number, number | null>,
): TagFilterGroup[] {
  return normalizeTagGroups(
    groups.map(group => ({ ...group, tag_ids: followIds(group.tag_ids, moved) })),
  )
}
