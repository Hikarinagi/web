import { linkCode, storeCode, storeOf } from '../src/wiki-link'

describe('linkCode', () => {
  it('turns a store page into the channel and the number recorded for it', () => {
    expect(linkCode('https://store.steampowered.com/app/4270390/D1ALogue/')).toEqual({
      code: 'STEAM',
      text: '4270390',
    })
    expect(
      linkCode('https://www.dlsite.com/maniax/work/=/product_id/rj01778440.html?locale=ja_JP'),
    ).toEqual({ code: 'DLSITE', text: 'RJ01778440' })
    expect(linkCode('https://dl.getchu.com/i/item4029472')).toEqual({
      code: 'GETCHU',
      text: 'item4029472',
    })
    expect(linkCode('https://www.getchu.com/soft.phtml?id=1381513')).toEqual({
      code: 'GETCHU',
      text: '1381513',
    })
    expect(linkCode('https://alicecult.itch.io/man-in-a-suit')).toEqual({
      code: 'ITCH',
      text: 'alicecult/man-in-a-suit',
    })
    expect(
      linkCode('  https://play.google.com/store/apps/details?id=jp.domeiapp.kinkoi  '),
    ).toEqual({ code: 'GOOGLE_PLAY', text: 'jp.domeiapp.kinkoi' })
  })

  it('turns a VNDB or Bangumi page into the number in the form each site records', () => {
    expect(linkCode('https://vndb.org/v17')).toEqual({ code: 'VNDB', text: 'v17' })
    expect(linkCode('https://vndb.org/s33261/edit')).toEqual({ code: 'VNDB', text: 's33261' })
    expect(linkCode('https://bgm.tv/subject/246982')).toEqual({ code: 'BANGUMI', text: '246982' })
    expect(linkCode('https://bangumi.tv/character/88382')).toEqual({
      code: 'BANGUMI',
      text: '88382',
    })
  })

  it('names the site without a number when the page is not one that has a number', () => {
    expect(linkCode('https://store.steampowered.com/search/?term=dialogue')).toEqual({
      code: 'STEAM',
      text: null,
    })
    expect(linkCode('https://vndb.org/v')).toEqual({ code: 'VNDB', text: null })
  })

  it('leaves out text that is not a web address and sites it does not know', () => {
    expect(linkCode('4270390')).toBeNull()
    expect(linkCode('v17')).toBeNull()
    expect(linkCode('ftp://store.steampowered.com/app/1/')).toBeNull()
    expect(linkCode('https://d1alogue.example.com/')).toBeNull()
  })
})

describe('storeCode', () => {
  it('keeps the sales form and platform it read from the address', () => {
    expect(storeCode('https://store.steampowered.com/app/2185290/')).toMatchObject({
      code: 'STEAM',
      text: '2185290',
      form: 'download',
      platforms: ['win'],
    })
    expect(storeOf('https://www.melonbooks.co.jp/detail/detail.php?product_id=3959033')).toEqual({
      code: 'MELONBOOKS',
      host: 'melonbooks.co.jp',
    })
  })
})
