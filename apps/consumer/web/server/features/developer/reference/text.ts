import { DEFAULT_LOCALE, SHARED_MESSAGES } from '@hikarinagi/shared'
import MarkdownIt from 'markdown-it'
import { REFERENCE_MESSAGES, type ReferenceLocale } from '~~/i18n/reference'
import type { ReferenceVersion } from '~/features/developer/versions'
import type { ReferenceText } from './types'

const markdown = new MarkdownIt()

const SHARED_FALLBACK: Record<string, string> = { lookupSite: 'channel' }

export function referenceLocale(value: unknown): ReferenceLocale {
  return typeof value === 'string' && value in REFERENCE_MESSAGES
    ? (value as ReferenceLocale)
    : DEFAULT_LOCALE
}

function plain(source: string): string {
  return markdown
    .parseInline(source, {})
    .flatMap(token => token.children ?? [])
    .map(token => (token.type === 'softbreak' ? ' ' : token.content))
    .join('')
}

export function referenceText(version: ReferenceVersion, locale: ReferenceLocale) {
  const messages: { text: Record<string, string>; codes: Record<string, Record<string, string>> } =
    REFERENCE_MESSAGES[locale][version]
  const shared: Record<string, Record<string, string>> = SHARED_MESSAGES[locale].code
  const translate = (source: string) => messages.text[source] ?? source

  return {
    line: (source: string | undefined) => (source ? plain(translate(source)) : ''),
    inline: (source: string | undefined): ReferenceText | undefined => {
      if (!source) return undefined
      const text = translate(source)
      return { text: plain(text), html: markdown.renderInline(text) }
    },
    block: (source: string | undefined): ReferenceText | undefined => {
      if (!source) return undefined
      const text = translate(source)
      return { text: plain(text), html: markdown.render(text) }
    },
    codes: (family: string): Record<string, string> => ({
      ...shared[SHARED_FALLBACK[family] ?? family],
      ...messages.codes[family],
    }),
  }
}

export type ReferenceTranslator = ReturnType<typeof referenceText>
