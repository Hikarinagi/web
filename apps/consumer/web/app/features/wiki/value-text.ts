import type { components } from '@hikarinagi/api-contract/v3'
import { dateText } from '~/features/entry/date'
import { roleLabel } from '~/features/entry/role'
import { CURRENCY_SYMBOL, langLabel } from '~/features/galgame/labels'
import { codeText, translate } from '~/utils/i18n'
import { spoilerLabel } from './spoiler'
import { codeLabel, DEPRECATION_REASONS, type ComparedStatement } from './values'

export function reasonLabel(reason: string): string {
  const known = DEPRECATION_REASONS.find(item => item === reason)
  return known ? translate(`wiki.reason.${known}`) : reason
}

export function qualifierText(
  statement: Pick<
    ComparedStatement,
    'period_from' | 'period_from_precision' | 'period_to' | 'period_to_precision' | 'part'
  > &
    Partial<Pick<ComparedStatement, 'language' | 'versions' | 'spoiler'>>,
): string | null {
  const from = statement.period_from
    ? dateText(statement.period_from, statement.period_from_precision)
    : null
  const to = statement.period_to
    ? dateText(statement.period_to, statement.period_to_precision)
    : null
  const period =
    from && to
      ? translate('wiki.qualifier.period', { from, to })
      : from
        ? translate('wiki.qualifier.from', { from })
        : to
          ? translate('wiki.qualifier.to', { to })
          : null
  const parts = [
    statement.part ? translate('wiki.qualifier.applies', { scope: statement.part }) : null,
    statement.versions?.length
      ? translate('wiki.qualifier.applies', {
          scope: statement.versions
            .map(version => version.label)
            .join(translate('wiki.qualifier.listSeparator')),
        })
      : null,
    statement.language ? langLabel(statement.language) : null,
    period,
    statement.spoiler && statement.spoiler !== 'NONE' ? spoilerLabel(statement.spoiler) : null,
  ].filter(Boolean)
  return parts.length ? parts.join(translate('wiki.value.separator')) : null
}

export function valueText(
  statement: Partial<ComparedStatement> & Pick<ComparedStatement, 'property'>,
  type: components['schemas']['EntryType'] | null = null,
): string {
  if (statement.date) return dateText(statement.date, statement.date_precision ?? null)
  if (statement.amount && Number(statement.amount) === 0 && !statement.currency)
    return translate('common.free')
  if (statement.amount && statement.currency) {
    const value = Number(statement.amount)
    const number = value.toLocaleString('en-US', {
      maximumFractionDigits: Number.isInteger(value) ? 0 : 2,
    })
    const symbol = CURRENCY_SYMBOL[statement.currency]
    const price = symbol ? `${symbol}${number}` : `${number} ${statement.currency}`
    if (statement.tax_included === true) return translate('wiki.value.taxIncluded', { price })
    if (statement.tax_included === false) return translate('wiki.value.taxExcluded', { price })
    return price
  }
  if (statement.property === 'CREDIT') {
    const song = [statement.song, codeText('songKind', statement.song_kind)]
      .filter(Boolean)
      .join(translate('wiki.value.separator'))
    const name = statement.text ?? statement.target?.label ?? ''
    const role = roleLabel(statement.code ?? '', type)
    return song
      ? translate('wiki.value.creditSong', { name, role, song })
      : translate('wiki.value.credit', { name, role })
  }
  if (statement.property === 'GAME_RELATION' && statement.target && statement.code)
    return statement.code === 'SAME_SERIES'
      ? translate('wiki.value.sameSeries', { title: statement.target.label })
      : translate('wiki.value.relation', {
          title: statement.target.label,
          relation: codeLabel('GAME_RELATION', statement.code),
        })
  if (statement.target)
    return statement.code
      ? translate('wiki.value.coded', {
          label: statement.target.label,
          code: codeLabel(statement.property, statement.code),
        })
      : statement.target.label
  const code = statement.code
  if (code) {
    if (['CHANNEL_CODE', 'EXTERNAL_LINK', 'IDENTIFIER'].includes(statement.property))
      return `${codeLabel(statement.property, code)} ${statement.text ?? ''}`
    if (!statement.text) return codeLabel(statement.property, code)
  }
  const text = statement.text?.replace(/\r\n?/g, '\n')
  if (text && statement.reading && statement.reading !== text)
    return translate('wiki.value.reading', { text, reading: statement.reading })
  return text ? text : statement.number == null ? '' : String(statement.number)
}
