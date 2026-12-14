import { DEFAULT_LOCALE, SHARED_MESSAGES } from '../locales'

const LOCAL_PART = /^[a-z\d!#$%&'*+\-/=?^_`{|}~¡-퟿豈-﷏ﷰ-￯]+$/i
const QUOTED_LOCAL_PART =
  /^([\s\x01-\x08\x0b\x0c\x0e-\x1f\x7f\x21\x23-\x5b\x5d-\x7e -퟿豈-﷏ﷰ-￯]|(\\[\x01-\x09\x0b\x0c\x0d-\x7f -퟿豈-﷏ﷰ-￯]))*$/i
const TOP_LEVEL = /^([a-z¡-¨ª-퟿豈-﷏ﷰ-￯]{2,}|xn[a-z0-9-]{2,})$/i
const LABEL = /^[\p{L}\p{M}\p{N}-]+$/u
const FULL_WIDTH = /[！-～]/

export function isValidEmail(email: string): boolean {
  if (email.length > 254 || FULL_WIDTH.test(email)) return false
  const at = email.lastIndexOf('@')
  const user = at === -1 ? '' : email.slice(0, at)
  const domain = email.slice(at + 1)
  const bytes = new TextEncoder()
  if (bytes.encode(user).length > 64 || bytes.encode(domain).length > 254) return false
  const labels = domain.split('.')
  const top = labels[labels.length - 1] ?? ''
  if (labels.length < 2 || !TOP_LEVEL.test(top)) return false
  if (!labels.every(label => label.length <= 63 && LABEL.test(label) && !/^-|-$/.test(label))) {
    return false
  }
  if (user.startsWith('"') && user.endsWith('"')) return QUOTED_LOCAL_PART.test(user.slice(1, -1))
  return user.split('.').every(part => LOCAL_PART.test(part) && !/\s/.test(part))
}

export function emailError(email: string): string | null {
  const messages = SHARED_MESSAGES[DEFAULT_LOCALE].validation.email
  if (!email) return messages.empty
  return isValidEmail(email) ? null : messages.format
}
