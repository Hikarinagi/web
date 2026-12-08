import { getQuery, type H3Event } from 'h3'
import {
  browseRoute,
  encodeTagGroup,
  readBrowseQuery,
  tagIdsOf,
} from '~/features/light-novel/explore'
import { fetchBackendData } from '../../../utils/backend-api'
import { followIds, followTags, readFilterLabels } from '../../../utils/browse-filters'
import { definePageBffHandler, redirectTo } from '../../../utils/page-bff'

async function handler(event: H3Event) {
  const state = readBrowseQuery(getQuery(event))
  const [list, histogram, tags, bunko] = await Promise.all([
    fetchBackendData(event, '/api/v3/light-novels', {
      query: {
        page: state.page,
        page_size: state.page_size,
        sort_field: state.sort_field,
        sort_order: state.sort_order,
        publication_status: state.publication_status,
        readable: state.readable || undefined,
        bunko_id: state.bunko_id,
        years: state.years.length ? state.years : undefined,
        tag_groups: state.tag_groups.length ? state.tag_groups.map(encodeTagGroup) : undefined,
      },
    }),
    fetchBackendData(event, '/api/v3/light-novels/histogram', {}),
    readFilterLabels(tagIdsOf(state.tag_groups), id =>
      fetchBackendData(event, '/api/v3/tags/{id}', { path: { id } }),
    ),
    readFilterLabels(state.bunko_id ? [state.bunko_id] : [], id =>
      fetchBackendData(event, '/api/v3/producers/{id}', { path: { id } }),
    ),
  ])
  if (tags.moved.size || bunko.moved.size) {
    redirectTo(
      browseRoute({
        ...state,
        tag_groups: followTags(state.tag_groups, tags.moved),
        bunko_id: state.bunko_id ? followIds([state.bunko_id], bunko.moved)[0] : undefined,
      }),
    )
  }

  return {
    list,
    histogram,
    selected_filter_labels: { tags: tags.labels, bunko: bunko.labels[0] ?? null },
    state,
  }
}

export type LightNovelsBrowsePageData = Awaited<ReturnType<typeof handler>>
export default definePageBffHandler(handler)
