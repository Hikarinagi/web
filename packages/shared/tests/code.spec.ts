import { PROPERTY_CODE_FAMILY, codesOf } from '../src/code'
import { SHARED_MESSAGES } from '../src/locales'
import { PLATFORM_CODES } from '../src/platform'

const families = SHARED_MESSAGES['zh-CN'].code

describe('the code labels', () => {
  it('key every label by a code a language-pack path can hold and give it a plain message', () => {
    for (const [family, labels] of Object.entries(families)) {
      for (const [code, label] of Object.entries(labels as Record<string, string>)) {
        expect(`${family}.${code}`).toMatch(/^[A-Za-z]+\.[A-Za-z0-9_-]+$/)
        expect(label).toMatch(/^[^@{}|]+$/)
      }
    }
  })

  it('point every wiki property that takes a code at a family of the pack', () => {
    for (const family of Object.values(PROPERTY_CODE_FAMILY)) {
      expect(Object.keys(families)).toContain(family)
    }
  })

  it('list the codes of a family in the order the pack names them', () => {
    expect(codesOf('platform')).toEqual([...PLATFORM_CODES])
    expect(codesOf('yesNo')).toEqual(['YES', 'NO'])
  })
})
