import { describe, expect, it } from 'vitest'
import { mergeFrames } from '../../../app/features/promotion/placement'

describe('mergeFrames', () => {
  it('puts each ad on the frame its position names, counting from 1', () => {
    expect(mergeFrames(['a', 'b', 'c'], ['X'], [1])).toEqual(['X', 'a', 'b', 'c'])
    expect(mergeFrames(['a', 'b', 'c'], ['X', 'Y'], [1, 3])).toEqual(['X', 'a', 'Y', 'b', 'c'])
  })

  it('adds the ads after the items when there are too few of them', () => {
    expect(mergeFrames(['a'], ['X'], [3])).toEqual(['a', 'X'])
    expect(mergeFrames([], ['X'], [1])).toEqual(['X'])
  })

  it('appends the ads that have no position of their own', () => {
    expect(mergeFrames(['a', 'b'], ['X', 'Y'], [1])).toEqual(['X', 'a', 'b', 'Y'])
  })

  it('keeps the items as they are without ads', () => {
    const items = ['a', 'b']
    expect(mergeFrames(items, [], [1])).toEqual(['a', 'b'])
    expect(items).toEqual(['a', 'b'])
  })
})
