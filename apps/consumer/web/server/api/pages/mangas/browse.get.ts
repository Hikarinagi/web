import { getQuery, type H3Event } from 'h3'
import { browseRoute, encodeTagGroup, readBrowseQuery, tagIdsOf } from '~/features/manga/explore'
import { fetchBackendData } from '../../../utils/backend-api'
import { followIds, followTags, readFilterLabels } from '../../../utils/browse-filters'
import { definePageBffHandler, redirectTo } from '../../../utils/page-bff'

async function handler(event: H3Event) {
  const state = readBrowseQuery(getQuery(event))
  const [list, histogram, genres, tags, magazine] = await Promise.all([
    fetchBackendData(event, '/api/v3/mangas', {
      query: {
        page: state.page,
        page_size: state.page_size,
        sort_field: state.sort_field,
        sort_order: state.sort_order,
        region: state.region,
        audience: state.audience,
        publication_status: state.publication_status,
        years: state.years.length ? state.years : undefined,
        magazine_id: state.magazine_id,
        tag: state.tag,
        tag_groups: state.tag_groups.length ? state.tag_groups.map(encodeTagGroup) : undefined,
        genre: state.genre.length ? state.genre : undefined,
      },
    }),
    fetchBackendData(event, '/api/v3/mangas/histogram', {}),
    fetchBackendData(event, '/api/v3/mangas/genres').catch(() => []),
    readFilterLabels(tagIdsOf(state.tag_groups), id =>
      fetchBackendData(event, '/api/v3/tags/{id}', { path: { id } }),
    ),
    readFilterLabels(state.magazine_id ? [state.magazine_id] : [], id =>
      fetchBackendData(event, '/api/v3/producers/{id}', { path: { id } }),
    ),
  ])
  if (tags.moved.size || magazine.moved.size) {
    redirectTo(
      browseRoute({
        ...state,
        tag_groups: followTags(state.tag_groups, tags.moved),
        magazine_id: state.magazine_id
          ? followIds([state.magazine_id], magazine.moved)[0]
          : undefined,
      }),
    )
  }

  return {
    list,
    histogram,
    genres: genres.map(genre => ({ key: genre.key, name: genre.name })),
    selected_filter_labels: { tags: tags.labels, magazine: magazine.labels[0] ?? null },
    state,
  }
}

export type MangasBrowsePageData = Awaited<ReturnType<typeof handler>>
export default definePageBffHandler(handler)
