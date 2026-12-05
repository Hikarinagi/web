import { referenceIds, referenceText } from '../src/wiki-reference'

const labels: Record<number, string> = {
  4: 'Summer Pockets REFLECTION BLUE',
  5: 'Summer Pockets',
  7: '千恋＊万花',
  8: 'ドキドキ文芸部Plus',
  9: '𠮷野家',
}
const label = (id: number) => labels[id]

describe('referenceText', () => {
  it('keeps the name of an entry reference and spaces it from Chinese on both sides when its start is known', () => {
    expect(
      referenceText(
        '把Summer Pockets REFLECTION BLUE（entry/4）合并进Summer Pockets（entry/5）',
        label,
      ),
    ).toBe('把 Summer Pockets REFLECTION BLUE 合并进 Summer Pockets')
    expect(
      referenceText(
        '把 Summer Pockets REFLECTION BLUE（entry/4） 合并进 Summer Pockets（entry/5）。',
        label,
      ),
    ).toBe('把 Summer Pockets REFLECTION BLUE 合并进 Summer Pockets。')
  })

  it('spaces only the end of a name whose start it cannot tell', () => {
    expect(referenceText('把Summer Pockets（entry/5）合并进去')).toBe('把Summer Pockets 合并进去')
    expect(referenceText('把Summer Pockets（entry/5）合并进去', () => 'Summer Pocket')).toBe(
      '把Summer Pockets 合并进去',
    )
  })

  it('adds nothing between CJK, before punctuation or inside a name', () => {
    expect(referenceText('把千恋＊万花（entry/7）的发售日核对一遍', label)).toBe(
      '把千恋＊万花的发售日核对一遍',
    )
    expect(referenceText('看ドキドキ文芸部Plus（entry/8）的封面', label)).toBe(
      '看ドキドキ文芸部Plus 的封面',
    )
    expect(referenceText('查一下 ONE.(entry/3)，再看（ [entry/6] ）。')).toBe('查一下 ONE.，再看。')
    expect(referenceText('去𠮷野家（entry/9）吃饭', label)).toBe('去𠮷野家吃饭')
  })

  it('writes a session reference as #N spaced from Chinese', () => {
    expect(referenceText('看看session/2里打开的页面')).toBe('看看 #2 里打开的页面')
    expect(referenceText('session/2 和 session/3')).toBe('#2 和 #3')
    expect(referenceText('see session/41.')).toBe('see #41.')
  })

  it('leaves text without references as it is', () => {
    expect(referenceText('cg过小，请选用原图')).toBe('cg过小，请选用原图')
    expect(referenceText('')).toBe('')
  })
})

describe('referenceIds', () => {
  it('lists each referenced entry once in order', () => {
    expect(referenceIds('A（entry/4）B（entry/5）A（entry/4）session/9')).toEqual([4, 5])
  })
})
