import { DEFAULT_LOCALE, SHARED_MESSAGES } from '../src/locales'
import { emailError, isValidEmail } from '../src/validation/email'

const messages = SHARED_MESSAGES[DEFAULT_LOCALE].validation.email

describe('isValidEmail', () => {
  it.each([
    'alice@example.com',
    'Alice.B+tag@Sub.Example.co.uk',
    'a@b.cn',
    "o'neil_x-y@mail-host.example.org",
    '"quoted name"@example.com',
    'alice@xn--fiqs8s.cn',
  ])('accepts the deliverable address %s', email => {
    expect(isValidEmail(email)).toBe(true)
  })

  it.each([
    ['a half-width full stop', 'alice@example.com.'],
    ['a half-width comma', 'alice@example.com,'],
    ['an ideographic full stop', 'alice@example.com。'],
    ['a full-width full stop', 'alice@example.com．'],
    ['a full-width comma', 'alice@example.com，'],
    ['an ideographic comma', 'alice@example.com、'],
  ])('refuses an address that ends in %s', (_, email) => {
    expect(isValidEmail(email)).toBe(false)
  })

  it.each([
    'al..ice@example.com',
    '.alice@example.com',
    'alice.@example.com',
    'alice@exa..mple.com',
    'alice@.example.com',
  ])('refuses consecutive, leading or trailing dots in %s', email => {
    expect(isValidEmail(email)).toBe(false)
  })

  it('takes letters of any script the way the API did, but no full-width forms or symbols', () => {
    expect(isValidEmail('用户@例子.中国')).toBe(true)
    expect(isValidEmail('josé@exemplo.com.br')).toBe(true)
    expect(isValidEmail('alice@例子．中国')).toBe(false)
    expect(isValidEmail('ａｌｉｃｅ@example.com')).toBe(false)
    expect(isValidEmail('alice@ｅｘａｍｐｌｅ.com')).toBe(false)
    expect(isValidEmail('alice@😀.com')).toBe(false)
  })

  it('refuses a top-level domain of one character or of digits only', () => {
    expect(isValidEmail('alice@example.c')).toBe(false)
    expect(isValidEmail('alice@example.1')).toBe(false)
    expect(isValidEmail('alice@123.456')).toBe(false)
    expect(isValidEmail('alice@localhost')).toBe(false)
  })

  it('refuses white space of any kind outside quotes', () => {
    for (const email of [
      ' alice@example.com',
      'alice@example.com ',
      'alice @example.com',
      'alice@ example.com',
      'alice　@example.com',
      'alice@example.com　',
      'ali\tce@example.com',
    ]) {
      expect([email, isValidEmail(email)]).toEqual([email, false])
    }
  })

  it('refuses a missing part, a hyphen at either end of a label and an underscore in the host', () => {
    for (const email of [
      '',
      'alice',
      '@example.com',
      'alice@',
      'alice@-example.com',
      'alice@example-.com',
      'alice@exam_ple.com',
    ]) {
      expect([email, isValidEmail(email)]).toEqual([email, false])
    }
  })

  it('refuses a local part over 64 bytes and an address over 254 characters', () => {
    expect(isValidEmail(`${'a'.repeat(64)}@example.com`)).toBe(true)
    expect(isValidEmail(`${'a'.repeat(65)}@example.com`)).toBe(false)
    expect(isValidEmail(`${'用'.repeat(22)}@example.com`)).toBe(false)
    expect(isValidEmail(`alice@${`${'a'.repeat(60)}.`.repeat(4)}com`)).toBe(true)
    expect(isValidEmail(`alice@${`${'a'.repeat(60)}.`.repeat(5)}com`)).toBe(false)
  })
})

describe('emailError', () => {
  it('asks for an address when there is none and names a malformed one', () => {
    expect(emailError('')).toBe(messages.empty)
    expect(emailError('alice@example.com。')).toBe(messages.format)
    expect(emailError('alice@example.com')).toBeNull()
  })
})
