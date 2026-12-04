import { codesOf, type CodeFamily, type CodeOf } from '@hikarinagi/shared'
import type * as v from 'valibot'
import type { MessageKey } from '~~/i18n/keys'

export function translate(key: MessageKey, params: Record<string, unknown> = {}): string {
  return useNuxtApp().$i18n.t(key, params)
}

export function tryTranslate(key: string, params: Record<string, unknown> = {}): string | null {
  const i18n = useNuxtApp().$i18n
  return i18n.te(key) ? i18n.t(key, params) : null
}

export function codeText<F extends CodeFamily>(family: F, code: CodeOf<F>): string
export function codeText(family: CodeFamily, code: string | null | undefined): string | null
export function codeText(family: CodeFamily, code: string | null | undefined): string | null {
  return code ? tryTranslate(`code.${family}.${code}`) : null
}

export function codeOptions(
  family: CodeFamily,
  codes: readonly string[] = codesOf(family),
): { value: string; label: string }[] {
  return codes.map(value => ({ value, label: codeText(family, value) ?? value }))
}

export function issueMessage(key: MessageKey, params: Record<string, unknown> = {}) {
  return (issue: v.BaseIssue<unknown>) =>
    translate(key, { requirement: issue.requirement, ...params })
}

export function currentLocale(): string {
  return useNuxtApp().$i18n.locale.value
}

export function formatList(items: string[]): string {
  return new Intl.ListFormat(currentLocale(), {
    type: 'conjunction',
    style: 'narrow',
  }).format(items)
}
