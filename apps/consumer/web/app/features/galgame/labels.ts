import { codeText } from '~/utils/i18n'

export const COVER_KIND_LABELS: Record<string, string> = {
  DIG: '数字版',
  PKGFRONT: '包装版',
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
