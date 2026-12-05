import { codeText } from '~/utils/i18n'
import type { MessageKey } from '~~/i18n/keys'

export const COVER_KIND_LABELS: Record<string, MessageKey> = {
  DIG: 'galgame.coverVote.kind.DIG',
  PKGFRONT: 'galgame.coverVote.kind.PKGFRONT',
}

export const CURRENCY_SYMBOL: Record<string, string> = {
  JPY: '¥',
  CNY: '¥',
  USD: '$',
  TWD: 'NT$',
  HKD: 'HK$',
  KRW: '₩',
}

export function langLabel(code: string | null | undefined): string {
  return codeText('language', code) ?? code ?? ''
}

export function relationLabel(code: string | null | undefined): string {
  return codeText('gameRelation', code) ?? code ?? ''
}
