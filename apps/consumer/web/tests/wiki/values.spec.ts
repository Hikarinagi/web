import { describe, expect, it } from 'vitest'
import { channelLabel, creditGroupLabel } from '~/features/entry/labels'
import { langLabel, relationLabel } from '~/features/galgame/labels'
import { platformLabel, sortPlatforms } from '~/features/galgame/platforms'
import { volumePrice } from '~/features/light-novel-volume/price'
import { qualifierText, reasonLabel, valueText } from '~/features/wiki/value-text'
import { codeLabel, relationPhrase } from '~/features/wiki/values'
import { codeOptions, codeText } from '~/utils/i18n'

describe('a free price', () => {
  it('reads as free in the editor and on volume pages, and other prices as before', () => {
    expect(valueText({ property: 'PRICE', amount: '0.00', currency: null })).toBe('免费')
    expect(
      valueText({ property: 'PRICE', amount: '0.00', currency: null, tax_included: false }),
    ).toBe('免费')
    expect(
      valueText({ property: 'PRICE', amount: '1800.00', currency: 'JPY', tax_included: true }),
    ).toBe('¥1,800（含税）')
    expect(volumePrice({ price_amount: 0, price_currency: null })).toBe('免费')
    expect(volumePrice({ price_amount: 700, price_currency: 'JPY' })).toBe('700 日元')
  })
})

describe('codeLabel', () => {
  it('names the edition of a volume set in Chinese', () => {
    expect(codeLabel('EDITION', 'COMPLETE')).toBe('完全版')
    expect(codeLabel('EDITION', 'DIGITAL')).toBe('电子单行本')
    expect(valueText({ property: 'EDITION', code: 'SPLIT' })).toBe('分册版')
  })

  it('names the codes of every coded property from the shared language pack and leaves an unknown code as it is', () => {
    expect(codeLabel('GAME_RELATION', 'SAME_SERIES')).toBe('同系列')
    expect(codeLabel('GAME_RELATION', 'SEQUEL')).toBe('续作')
    expect(codeLabel('LANGUAGE', 'zh-Hant')).toBe('繁体中文')
    expect(codeLabel('PLATFORM', 'win')).toBe('Windows')
    expect(codeLabel('CHANNEL_CODE', 'TORANOANA')).toBe('とらのあな')
    expect(codeLabel('CREDIT', 'ORIGINAL_ART')).toBe('原画')
    expect(codeLabel('SERIES_RELATION', 'ART_BOOK')).toBe('设定集')
    expect(codeLabel('ORGANIZATION_TYPE', 'CIRCLE')).toBe('同人社团')
    expect(codeLabel('WEBSITE', 'AGENCY_PAGE')).toBe('所属事务所页面')
    expect(codeLabel('IDENTIFIER', 'NCL_AUTHORITY')).toBe('作者编号（台湾）')
    expect(codeLabel('CAST_ROLE', 'SUPPORTING')).toBe('配角')
    expect(codeLabel('PROTAGONIST', 'YES')).toBe('是')
    expect(codeLabel('CAPTURABLE', 'NO')).toBe('否')
    expect(codeLabel('RELEASE_STATUS', 'PLANNED')).toBe('计划中')
    expect(codeLabel('AGE_RATING', 'R18')).toBe('R-18')
    expect(codeLabel('INCLUDED_GAME', 'PORT')).toBe('移植')
    expect(codeLabel('BOOK_FORMAT', 'BUNKO')).toBe('文库本')
    expect(codeLabel('PUBLICATION_STATUS', 'HIATUS')).toBe('中断')
    expect(codeLabel('GAME_RELATION', 'SOMETHING_NEW')).toBe('SOMETHING_NEW')
    expect(codeLabel('TITLE', 'win')).toBe('win')
  })
})

describe('the per-feature labels', () => {
  it('name galgame relations, languages, platforms and channels as the pages show them', () => {
    expect(relationLabel('FAN_DISC')).toBe('FD')
    expect(relationLabel(null)).toBe('')
    expect(langLabel('pt-br')).toBe('葡萄牙语（巴西）')
    expect(langLabel('xx')).toBe('xx')
    expect(platformLabel('xxs')).toBe('Xbox Series X/S')
    expect(sortPlatforms(['oth', 'ps4', 'win'])).toEqual(['win', 'ps4', 'oth'])
    expect(channelLabel(null)).toBe('')
    expect(creditGroupLabel('VOCALS', [{ song_kind: 'THEME' }])).toBe('主题歌演唱')
  })

  it('build select options in the order the pack lists the codes', () => {
    expect(codeOptions('language', ['zh-Hans', 'ja']).map(option => option.label)).toEqual([
      '简体中文',
      '日语',
    ])
    expect(codeOptions('songKind')).toEqual([
      { value: 'THEME', label: '主题歌' },
      { value: 'INSERT', label: '插入歌' },
    ])
    expect(codeText('galgameRateStatus', 'COMPLETED')).toBe('通关')
    expect(codeText('mangaRateStatus', null)).toBeNull()
  })
})

describe('valueText', () => {
  it('names the song of a song credit and whether it is a theme or insert song', () => {
    expect(
      valueText({
        property: 'CREDIT',
        text: '美郷あき',
        code: 'VOCALS',
        song: 'DESIRE',
        song_kind: 'THEME',
      }),
    ).toBe('美郷あき（歌曲演唱：DESIRE，主题歌）')
    expect(valueText({ property: 'CREDIT', text: '西又葵', code: 'ORIGINAL_ART' })).toBe(
      '西又葵（原画）',
    )
  })

  it('writes a date at its precision', () => {
    expect(
      valueText({ property: 'RELEASE_DATE', date: '2026-10-01', date_precision: 'MONTH' }),
    ).toBe('2026 年 10 月')
  })

  it('names the site an external link or channel code belongs to', () => {
    expect(valueText({ property: 'EXTERNAL_LINK', code: 'BANGUMI', text: '1744' })).toBe(
      'Bangumi 1744',
    )
    expect(valueText({ property: 'CHANNEL_CODE', code: 'STEAM', text: '1066300' })).toBe(
      'Steam 1066300',
    )
  })

  it('writes a game relation as what the holding game is to the other one', () => {
    const target = { id: 539, type: 'GAME' as const, label: 'D.C. 〜ダ・カーポ〜' }
    expect(valueText({ property: 'GAME_RELATION', code: 'SEQUEL', target })).toBe(
      '是《D.C. 〜ダ・カーポ〜》的续作',
    )
    expect(valueText({ property: 'GAME_RELATION', code: 'SAME_SERIES', target })).toBe(
      '与《D.C. 〜ダ・カーポ〜》同系列',
    )
  })
})

describe('qualifierText', () => {
  it('names what a value applies to', () => {
    const plain = {
      period_from: null,
      period_from_precision: null,
      period_to: null,
      period_to_precision: null,
      part: null,
    }
    expect(qualifierText(plain)).toBeNull()
    expect(qualifierText({ ...plain, part: '体验版' })).toBe('适用于体验版')
  })

  it('names the spoiler level after the qualifiers, and nothing for a value that spoils nothing', () => {
    const plain = {
      period_from: null,
      period_from_precision: null,
      period_to: null,
      period_to_precision: null,
      part: null,
    }
    expect(qualifierText({ ...plain, spoiler: 'NONE' })).toBeNull()
    expect(qualifierText({ ...plain, spoiler: 'MINOR' })).toBe('轻微剧透')
    expect(qualifierText({ ...plain, language: 'en', spoiler: 'MAJOR' })).toBe('英语，严重剧透')
  })
})

describe('reasonLabel', () => {
  it('names every withdrawal reason, the malformed one included', () => {
    expect(reasonLabel('MALFORMED')).toBe('取值不合格式')
    expect(reasonLabel('CONTRADICTED')).toBe('内容有误')
    expect(reasonLabel('UNHEARD_OF')).toBe('UNHEARD_OF')
  })
})

describe('relationPhrase', () => {
  it('writes a relation from the point of view of this work', () => {
    expect(relationPhrase('GAME_RELATION', 'SEQUEL', 'other')).toBe('它是本作的续作')
    expect(relationPhrase('GAME_RELATION', 'SEQUEL', 'self')).toBe('本作是它的续作')
    expect(relationPhrase('GAME_RELATION', 'SAME_SERIES', 'other')).toBe('它与本作同系列')
  })
})
