import { getQuery, type H3Event } from 'h3'
import { browseRoute, encodeTagGroup, readBrowseQuery, tagIdsOf } from '~/features/galgame/explore'
import { fetchBackendData } from '../../../utils/backend-api'
import { followIds, followTags, readFilterLabels } from '../../../utils/browse-filters'
import { definePageBffHandler, redirectTo } from '../../../utils/page-bff'

async function handler(event: H3Event) {
  const state = readBrowseQuery(getQuery(event))
  const [list, histogram, producers, tags, staff] = await Promise.all([
    fetchBackendData(event, '/api/v3/galgames', {
      query: {
        page: state.page,
        page_size: state.page_size,
        sort_field: state.sort_field,
        sort_order: state.sort_order,
        release_periods: state.years.length ? state.years.map(String) : undefined,
        platforms: state.platforms.length ? state.platforms : undefined,
        origin_lang: state.origin_lang.length ? state.origin_lang : undefined,
        producer_ids: state.producer_ids.length ? state.producer_ids : undefined,
        tag_groups: state.tag_groups.length ? state.tag_groups.map(encodeTagGroup) : undefined,
        staff_person_ids: state.staff_person_ids.length ? state.staff_person_ids : undefined,
        staff_role: state.staff_role,
        include_dev: state.include_dev || undefined,
      },
    }),
    fetchBackendData(event, '/api/v3/galgames/histogram', {}),
    readFilterLabels(state.producer_ids, id =>
      fetchBackendData(event, '/api/v3/producers/{id}', { path: { id } }),
    ),
    readFilterLabels(tagIdsOf(state.tag_groups), id =>
      fetchBackendData(event, '/api/v3/tags/{id}', { path: { id } }),
    ),
    readFilterLabels(state.staff_person_ids, id =>
      fetchBackendData(event, '/api/v3/people/{id}', { path: { id } }),
    ),
  ])
  if (producers.moved.size || tags.moved.size || staff.moved.size) {
    redirectTo(
      browseRoute({
        ...state,
        producer_ids: followIds(state.producer_ids, producers.moved),
        tag_groups: followTags(state.tag_groups, tags.moved),
        staff_person_ids: followIds(state.staff_person_ids, staff.moved),
      }),
    )
  }

  return {
    list,
    histogram,
    selected_filter_labels: {
      producers: producers.labels,
      tags: tags.labels,
      staff: staff.labels,
    },
    state,
  }
}

export type GalgamesBrowsePageData = Awaited<ReturnType<typeof handler>>
export default definePageBffHandler(handler)
