import { describe, expect, it } from 'vitest'
import { browseRoute, readBrowseQuery } from '../../../app/features/manga/explore'
import {
  browseRoute as novelBrowseRoute,
  readBrowseQuery as readNovelBrowseQuery,
} from '../../../app/features/light-novel/explore'

describe('book browse status filter', () => {
  it('filters manga and light novels by the publication status and writes it back to the address', () => {
    const manga = readBrowseQuery({ status: 'completed' })
    const novel = readNovelBrowseQuery({ status: 'hiatus' })

    expect(manga.publication_status).toBe('COMPLETED')
    expect(novel.publication_status).toBe('HIATUS')
    expect(browseRoute(manga)).toBe('/mangas/browse?status=completed')
    expect(novelBrowseRoute(novel)).toBe('/light-novels/browse?status=hiatus')
  })

  it('ignores a status outside the publication statuses', () => {
    expect(readBrowseQuery({ status: 'serializing' }).publication_status).toBeUndefined()
    expect(readNovelBrowseQuery({ status: 'finished' }).publication_status).toBeUndefined()
  })
})
