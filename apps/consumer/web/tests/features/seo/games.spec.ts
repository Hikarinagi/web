import { describe, expect, it } from 'vitest'
import { galgameSeo } from '../../../app/features/seo/galgame'
import { galgameDownloadSeo } from '../../../app/features/seo/galgame-download'
import { workTitle } from '../../../app/features/seo/shared'
import { i18n } from '../../stubs/i18n'

const t = (key: string, params: Record<string, unknown> = {}) => i18n.global.t(key, params)

function page(galgame: Record<string, unknown>, aliases: string[]) {
  return {
    galgame: {
      id: 2330,
      origin_lang: 'ja',
      release_date: '2024-05-31T00:00:00.000Z',
      platforms: ['Windows'],
      download_resource_count: 1,
      trans_intro: null,
      origin_intro: null,
      ...galgame,
    },
    credits: { groups: [{ code: 'DEVELOPER', credits: [{ text: 'CRYSTALiA' }] }] },
    facts: [{ property: 'ALIAS', values: aliases.map(text => ({ text })) }],
    rate_stats: null,
  }
}

describe('workTitle', () => {
  it('puts the other names in brackets after the name and the section words last', () => {
    expect(workTitle(t as never, '义妹生活', ['義妹生活', '义妹生活'], '轻小说')).toBe(
      '义妹生活（義妹生活）轻小说',
    )
  })

  it('separates the name from the section words with a space when no other name is left', () => {
    expect(workTitle(t as never, 'はざまたそがれ', ['はざまたそがれ', undefined], 'Galgame')).toBe(
      'はざまたそがれ Galgame',
    )
  })

  it('drops other names from the end until the title fits', () => {
    const name = '名'.repeat(40)
    const origin = '原'.repeat(30)
    const alias = '别'.repeat(30)

    expect(workTitle(t as never, name, [origin, alias], '轻小说')).toBe(
      `${name}（${origin}）轻小说`,
    )
    expect(workTitle(t as never, name, ['原'.repeat(60), alias], '轻小说')).toBe(`${name} 轻小说`)
  })
})

describe('galgame page meta', () => {
  it('names the game by its translated title, its original title and one Chinese alias', () => {
    const seo = galgameSeo(
      page({ trans_title: '越界恋人!!', origin_title: 'ディメンション凸ラバース!!' }, [
        'Dimension Totsu Lovers!!',
        '次元凸破恋战姬!!',
        '越界戀人!!',
      ]) as never,
      t as never,
    )
    const game = seo.schema[0] as Record<string, unknown>

    expect(seo.title).toBe(
      '越界恋人!!（ディメンション凸ラバース!!、次元凸破恋战姬!!）Galgame 介绍与评分',
    )
    expect(game.alternateName).toEqual([
      'ディメンション凸ラバース!!',
      'Dimension Totsu Lovers!!',
      '次元凸破恋战姬!!',
      '越界戀人!!',
    ])
  })

  it('keeps a game without a translated title to its original title', () => {
    const seo = galgameSeo(
      page({ trans_title: null, origin_title: 'はざまたそがれ' }, []) as never,
      t as never,
    )
    const game = seo.schema[0] as Record<string, unknown>

    expect(seo.title).toBe('はざまたそがれ Galgame 介绍与评分')
    expect(game.alternateName).toBeUndefined()
  })

  it('leaves the word for downloads to the downloads page', () => {
    const detail = galgameSeo(
      page({ trans_title: '越界恋人!!', origin_title: 'ディメンション凸ラバース!!' }, []) as never,
      t as never,
    )
    const downloads = galgameDownloadSeo(
      {
        galgame: {
          id: 2330,
          trans_title: '越界恋人!!',
          origin_title: 'ディメンション凸ラバース!!',
          trans_intro: '距『黑列车』将反现实灾害散布全球的那一日，已过去两百年。',
        },
        display: { brands: [{ text: 'CRYSTALiA' }] },
        downloads: { resources: [{ platform: ['Windows'], files: [{}, {}] }] },
      } as never,
      t as never,
    )

    expect(detail.title).not.toContain('下载')
    expect(downloads.title).toBe('越界恋人!!（ディメンション凸ラバース!!）Galgame 下载')
    expect(downloads.description).toContain('共 2 个文件')
    expect(downloads.description).not.toContain('黑列车')
  })
})
