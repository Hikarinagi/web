import type { components } from '@hikarinagi/api-contract/v3'
import { langLabel } from '~/features/galgame/labels'
import { platformLabel } from '~/features/galgame/platforms'
import { codeText, translate } from '~/utils/i18n'
import type { BackendFactValue } from './contract'

type EntryProperty = components['schemas']['FactDto']['property']

export const SONG_ROLES = ['LYRICS', 'COMPOSITION', 'ARRANGEMENT', 'VOCALS']

const IMPORT_SOURCE_LABELS: Record<string, string> = {
  VNDB: 'VNDB',
  BANGUMI: 'Bangumi',
}

export function creditRoleLabel(code: string): string {
  return codeText('creditRole', code) ?? code
}

export function sharedSongKind(credits: { song_kind?: string | null }[]): string | null {
  const [kind, ...rest] = new Set(credits.map(credit => credit.song_kind))
  return rest.length ? null : codeText('songKind', kind)
}

export function creditGroupLabel(code: string, credits: { song_kind?: string | null }[]): string {
  const kind = sharedSongKind(credits)
  return kind
    ? creditRoleLabel(code).replace(translate('common.song'), kind)
    : creditRoleLabel(code)
}

export function versionKindLabel(code: string | null): string | null {
  return code ? (codeText('versionKind', code) ?? code) : null
}

export function releaseStatusLabel(code: string | null): string | null {
  return code ? (codeText('releaseStatus', code) ?? code) : null
}

export function ageRatingLabel(code: string | null): string | null {
  return code ? (codeText('ageRating', code) ?? code) : null
}

export function importSourceText(codes: string[]): string {
  const named = [
    ...new Set(codes.map(code => IMPORT_SOURCE_LABELS[code] ?? translate('entry.source.legacy'))),
  ]
  return named.join(translate('common.listSeparator'))
}

export function channelLabel(code: string | null): string {
  return codeText('channel', code) ?? code ?? ''
}

export function factText(property: EntryProperty, value: BackendFactValue): string {
  if (property === 'PLATFORM') return platformLabel(value.code ?? value.text)
  if (property === 'LANGUAGE') return langLabel(value.code ?? value.text)
  if (property === 'RELEASE_STATUS') return releaseStatusLabel(value.code) ?? value.text
  if (property === 'AGE_RATING') return ageRatingLabel(value.code) ?? value.text
  if (property === 'CHANNEL_CODE') return `${channelLabel(value.code)} ${value.text}`
  if (property === 'CREDIT' && value.code) return `${creditRoleLabel(value.code)} ${value.text}`
  if (value.target_id !== null && value.code)
    return translate('entry.fact.version', {
      text: value.text,
      kind: versionKindLabel(value.code),
    })
  return value.text
}

export function titleText(title: string | null | undefined): string {
  return title?.trim() ? title : translate('entry.untitled')
}
