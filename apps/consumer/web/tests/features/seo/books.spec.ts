import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { lightNovelSeo } from '../../../app/features/seo/light-novel'
import { mangaSeo } from '../../../app/features/seo/manga'
import { mangaVolumeSeo } from '../../../app/features/seo/manga-volume'

describe('book page meta outside a Nuxt instance', () => {
  const stub = (globalThis as { useNuxtApp?: unknown }).useNuxtApp
  const t = (key: string, params: Record<string, unknown> = {}) =>
    ({
      'code.publicationStatus.COMPLETED': '已完结',
      'code.publicationStatus.HIATUS': '中断',
      'book.volume.number': `第 ${String(params.number)} 卷`,
    })[key] ?? key

  beforeEach(() => {
    Object.assign(globalThis, {
      useNuxtApp: () => {
        throw new Error('no Nuxt instance')
      },
    })
  })

  afterEach(() => {
    Object.assign(globalThis, { useNuxtApp: stub })
  })

  it('builds the title and description of a light novel, a manga and a manga volume from the text function it is given', () => {
    const novel = lightNovelSeo(
      {
        light_novel: {
          id: 1,
          name: '銀河英雄伝説',
          name_cn: '银河英雄传说',
          total_volumes: 10,
          publication_status: 'COMPLETED',
          summary: null,
          summary_cn: null,
          publication_date: '1982-11-30T00:00:00.000Z',
        },
        people: [{ relation: 'author', person: { name: '田中芳樹' } }],
        producers: [{ relation: 'publisher', producer: { name: '徳間書店' } }],
        volumes: [],
        rate_stats: null,
      } as never,
      t as never,
    )
    const manga = mangaSeo(
      {
        manga: {
          id: 2,
          name: 'ベルセルク',
          name_cn: '剑风传奇',
          publication_status: 'HIATUS',
          summary: null,
          summary_cn: null,
          publication_date: null,
        },
        people: [{ code: 'AUTHOR', person: { name: '三浦建太郎' } }],
        producers: [],
        volumes: [{}, {}],
        chapters: [],
        rate_stats: null,
      } as never,
      t as never,
    )
    const volume = mangaVolumeSeo(
      {
        volume: {
          id: 3,
          name: null,
          name_cn: null,
          volume_label: '41',
          volume_number: 41,
          isbn: null,
          publication_date: null,
          page_count: null,
          summary: null,
          summary_cn: null,
          manga: { id: 2, name: 'ベルセルク', name_cn: '剑风传奇' },
        },
      } as never,
      t as never,
    )

    expect(novel.title).toBe('「银河英雄传说」田中芳樹 轻小说')
    expect(novel.description.at(-1)).toContain('共 10 卷，已完结')
    expect(manga.title).toBe('「剑风传奇」三浦建太郎 漫画')
    expect(manga.description.at(-1)).toContain('单行本 2 卷，中断')
    expect(volume.title).toBe('「剑风传奇」第 41 卷 漫画单行本')
  })
})
