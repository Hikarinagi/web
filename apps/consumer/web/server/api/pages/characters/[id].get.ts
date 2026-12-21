import { getQuery, type H3Event } from 'h3'
import {
  appearancesOf,
  galgameCast,
  isDefaultWork,
  pickAppearance,
  readSpoiler,
  readWork,
  seriesCast,
} from '~/features/character/appearances'
import { fetchBackendData } from '../../../utils/backend-api'
import { definePageBffHandler } from '../../../utils/page-bff'
import { readId } from '../../../utils/page-query'

async function handler(event: H3Event) {
  const id = readId(event)
  const spoiler = readSpoiler(getQuery(event)) ?? undefined
  const query = { page: 1, page_size: 100, sort: 'recent', spoiler } as const

  const [character, galgames, light_novels, mangas, contributors] = await Promise.all([
    fetchBackendData(event, '/api/v3/characters/{id}', { path: { id }, query: { spoiler } }),
    fetchBackendData(event, '/api/v3/characters/{id}/galgames', { path: { id }, query }).catch(
      () => null,
    ),
    fetchBackendData(event, '/api/v3/characters/{id}/light-novels', { path: { id }, query }).catch(
      () => null,
    ),
    fetchBackendData(event, '/api/v3/characters/{id}/mangas', { path: { id }, query }).catch(
      () => null,
    ),
    fetchBackendData(event, '/api/v3/characters/{id}/contributors', { path: { id } }),
  ])

  const list = appearancesOf({ galgames, light_novels, mangas })
  const requested = readWork(getQuery(event))
  const work = pickAppearance(list, requested)
  const path = { id: work?.id ?? 0 }
  const cast = await (
    work?.kind === 'galgame'
      ? fetchBackendData(event, '/api/v3/galgames/{id}/characters', {
          path,
          query: { spoiler },
        }).then(galgameCast)
      : work?.kind === 'light-novel'
        ? fetchBackendData(event, '/api/v3/light-novels/{id}/characters', {
            path,
            query: { spoiler },
          }).then(seriesCast)
        : work?.kind === 'manga'
          ? fetchBackendData(event, '/api/v3/mangas/{id}/characters', {
              path,
              query: { spoiler },
            }).then(seriesCast)
          : Promise.resolve([])
  ).catch(() => [])

  return {
    character,
    galgames,
    light_novels,
    mangas,
    contributors,
    cast,
    selected: work?.key ?? null,
    redundant_work: isDefaultWork(list, requested),
    spoiler: spoiler ?? ('NONE' as const),
  }
}

export type CharacterPageData = Awaited<ReturnType<typeof handler>>
export default definePageBffHandler(handler, {
  mergedRedirect: id => `/characters/${id}`,
})
