import type { components } from '@hikarinagi/api-contract/v3'
import type { topVotedMedia } from '~/utils/media/image'

type Schemas = components['schemas']
type Cover = NonNullable<ReturnType<typeof topVotedMedia<{ src: string }>>>

export type OrgWorkKind = 'game' | 'novel' | 'manga'
export type OrgMode = 'history' | 'shelf' | 'hub' | 'serials'

export interface OrgWork {
  kind: OrgWorkKind
  id: number
  title: string
  original: string
  cover: Cover | null
  date: string | null
  precision: string | null
  roles: string[]
  rating: { average: number | null; count: number }
  volumes: number | null
  label: { id: number; name: string } | null
  people: { code: string; person_id: number; name: string }[]
  authors: string
}

export const KIND_PATHS: Record<OrgWorkKind, string> = {
  game: 'galgames',
  novel: 'light-novels',
  manga: 'mangas',
}

export const today = () => new Date().toISOString().slice(0, 10)

export function orgMode(type: string | null, stats: Schemas['ProducerStatsDto']): OrgMode {
  if (type === 'LABEL') return 'shelf'
  if (type === 'PLATFORM' || type === 'MAGAZINE') return 'serials'
  if (type === 'BRAND' || type === 'CIRCLE') return 'history'
  const count = (kind: string) =>
    stats.groups.filter(group => group.kind === kind).reduce((sum, group) => sum + group.count, 0)
  const has = (kind: string, code: string) =>
    stats.codes.some(item => item.kind === kind && item.code === code)
  const books = count('light_novel') + count('manga')
  if (type === 'COMPANY' && books && !count('galgame')) return 'hub'
  if (count('galgame')) return 'history'
  if (has('manga', 'MAGAZINE')) return 'serials'
  if (has('light_novel', 'LABEL')) return 'shelf'
  return books ? 'hub' : 'history'
}

export const groupCode = (group: { kind: string; code: string | null }) =>
  group.kind === 'galgame' ? `game:${group.code}` : group.kind === 'light_novel' ? 'novel' : 'manga'

export function groupQuery(code: string) {
  if (code.startsWith('game:')) return { kind: 'galgame' as const, code: code.slice(5) }
  if (code === 'novel') return { kind: 'light_novel' as const }
  if (code === 'manga') return { kind: 'manga' as const }
  return {}
}

export function yearBuckets(stats: Schemas['ProducerStatsDto'], tab: string) {
  const counts = new Map<number, number>()
  for (const bucket of stats.years)
    if (tab === 'ALL' || groupCode(bucket) === tab)
      counts.set(bucket.year, (counts.get(bucket.year) ?? 0) + bucket.count)
  return [...counts].map(([year, count]) => ({ year, count })).sort((a, b) => a.year - b.year)
}
