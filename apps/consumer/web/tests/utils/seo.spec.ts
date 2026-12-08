import { describe, expect, it } from 'vitest'
import { canonicalPath, resolveSeoUrl, zhText } from '../../app/utils/seo'

describe('canonicalPath', () => {
  it('keeps the page number of a plain paged list', () => {
    expect(canonicalPath('/people/5/galgames', { page: '3' })).toBe('/people/5/galgames?page=3')
  })

  it('drops the first page and a page number that is not one', () => {
    expect(canonicalPath('/people/5/galgames', { page: '1' })).toBe('/people/5/galgames')
    expect(canonicalPath('/people/5/galgames', { page: 'x' })).toBe('/people/5/galgames')
    expect(canonicalPath('/people/5/galgames', {})).toBe('/people/5/galgames')
  })

  it('collapses filtered, sorted and selected views onto the bare path', () => {
    expect(canonicalPath('/galgames/browse', { page: '2', tag_groups: 'include.and.7' })).toBe(
      '/galgames/browse',
    )
    expect(canonicalPath('/characters/7', { work: 'g1', spoiler: 'MINOR' })).toBe('/characters/7')
  })
})

describe('resolveSeoUrl', () => {
  it('joins a path to the site address', () => {
    expect(resolveSeoUrl('/characters/7', 'https://www.hikarinagi.org')).toBe(
      'https://www.hikarinagi.org/characters/7',
    )
    expect(resolveSeoUrl('/people/5/galgames?page=3', 'https://www.hikarinagi.org/')).toBe(
      'https://www.hikarinagi.org/people/5/galgames?page=3',
    )
  })

  it('gives nothing without a site address', () => {
    expect(resolveSeoUrl('/characters/7', '')).toBe(undefined)
  })
})

describe('zhText', () => {
  it('keeps Chinese text', () => {
    const value = '在国中时期创下五十次失恋纪录的著名坏学生樱木花道，进入了县立湘北高中。'
    expect(zhText(value)).toBe(value)
  })

  it('drops Japanese text', () => {
    expect(zhText('明るく前向きな性格と、「やってみよう！」の一言で行動する好奇心の持ち主。')).toBe(
      undefined,
    )
    expect(zhText('カタカナダケノブンショウデス')).toBe(undefined)
  })

  it('keeps Chinese text quoting a Japanese title', () => {
    const value =
      '本作改编自川原砾创作的轻小说《ソードアート・オンライン》，讲述玩家被困在虚拟世界中，必须通关死亡游戏才能返回现实的故事，动画由知名工作室制作并于二零一二年七月开始播出，全二十五话。'
    expect(zhText(value)).toBe(value)
  })

  it('drops Japanese text that is kanji heavy', () => {
    expect(zhText('機動戦士ガンダム第08MS小隊、地球連邦軍の陸戦部隊を描いた物語')).toBe(undefined)
  })

  it('drops text without Han characters', () => {
    expect(zhText('A visual novel developed by an independent studio.')).toBe(undefined)
  })

  it('drops empty values', () => {
    expect(zhText('')).toBe(undefined)
    expect(zhText(null)).toBe(undefined)
    expect(zhText(undefined)).toBe(undefined)
  })
})
