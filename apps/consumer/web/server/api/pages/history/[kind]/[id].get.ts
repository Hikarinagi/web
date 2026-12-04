import { createError, getRouterParam, type H3Event } from 'h3'
import { fetchBackendData } from '~~/server/utils/backend-api'
import { definePageBffHandler } from '~~/server/utils/page-bff'
import { readId, readPage } from '~~/server/utils/page-query'

async function handler(event: H3Event) {
  const id = readId(event)
  const path = { id }
  const query = { page: readPage(event), page_size: 20 }
  const named = (title: string | null, original: string | null) => ({
    title,
    subtitle: original && title !== original ? original : null,
  })
  switch (getRouterParam(event, 'kind')) {
    case 'entries': {
      const [entry, changes] = await Promise.all([
        fetchBackendData(event, '/api/v3/wiki/entries/{id}', { path }),
        fetchBackendData(event, '/api/v3/wiki/entries/{id}/history', { path, query }),
      ])
      return {
        ...named(entry.label || null, null),
        number: null,
        entry: { id: entry.id, type: entry.type },
        changes,
      }
    }
    case 'galgames': {
      const [display, changes] = await Promise.all([
        fetchBackendData(event, '/api/v3/galgames/{id}/display', { path }),
        fetchBackendData(event, '/api/v3/galgames/{id}/history', { path, query }),
      ])
      return { ...named(display.title, display.original_title), number: null, entry: null, changes }
    }
    case 'light-novels': {
      const [novel, changes] = await Promise.all([
        fetchBackendData(event, '/api/v3/light-novels/{id}', { path }),
        fetchBackendData(event, '/api/v3/light-novels/{id}/history', { path, query }),
      ])
      return {
        ...named(novel.name_cn || novel.name, novel.name),
        number: null,
        entry: null,
        changes,
      }
    }
    case 'light-novel-volumes': {
      const [volume, changes] = await Promise.all([
        fetchBackendData(event, '/api/v3/light-novel-volumes/{id}', { path }),
        fetchBackendData(event, '/api/v3/light-novel-volumes/{id}/history', { path, query }),
      ])
      return {
        ...named(volume.name_cn || volume.name || volume.volume_label || null, volume.name),
        number: null,
        entry: null,
        changes,
      }
    }
    case 'mangas': {
      const [manga, changes] = await Promise.all([
        fetchBackendData(event, '/api/v3/mangas/{id}', { path }),
        fetchBackendData(event, '/api/v3/mangas/{id}/history', { path, query }),
      ])
      return {
        ...named(manga.name_cn || manga.name, manga.name),
        number: null,
        entry: null,
        changes,
      }
    }
    case 'manga-volumes': {
      const [volume, changes] = await Promise.all([
        fetchBackendData(event, '/api/v3/manga-volumes/{id}', { path }),
        fetchBackendData(event, '/api/v3/manga-volumes/{id}/history', { path, query }),
      ])
      return {
        ...named(volume.name_cn || volume.name || null, volume.name),
        number: volume.volume_number,
        entry: null,
        changes,
      }
    }
    case 'characters': {
      const [character, changes] = await Promise.all([
        fetchBackendData(event, '/api/v3/characters/{id}', { path }),
        fetchBackendData(event, '/api/v3/characters/{id}/history', { path, query }),
      ])
      return {
        ...named(character.trans_name || character.name, character.name),
        number: null,
        entry: null,
        changes,
      }
    }
    case 'people': {
      const [person, changes] = await Promise.all([
        fetchBackendData(event, '/api/v3/people/{id}', { path }),
        fetchBackendData(event, '/api/v3/people/{id}/history', { path, query }),
      ])
      return {
        ...named(person.trans_name || person.name, person.name),
        number: null,
        entry: null,
        changes,
      }
    }
    case 'producers': {
      const [producer, changes] = await Promise.all([
        fetchBackendData(event, '/api/v3/producers/{id}', { path }),
        fetchBackendData(event, '/api/v3/producers/{id}/history', { path, query }),
      ])
      return { ...named(producer.name, null), number: null, entry: null, changes }
    }
  }
  throw createError({ statusCode: 404, statusMessage: 'Not Found' })
}

export type HistoryPageData = Awaited<ReturnType<typeof handler>>
export default definePageBffHandler(handler, {
  mergedRedirect: (id, event) => {
    const kind = getRouterParam(event, 'kind')
    return kind === 'entries' ? `/entries/${id}/history` : `/${kind}/${id}/revisions`
  },
})
