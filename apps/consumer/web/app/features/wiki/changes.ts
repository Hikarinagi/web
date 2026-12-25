import type { components } from '@hikarinagi/api-contract/v3'
import type { MessageKey } from '~~/i18n/keys'

export type WikiChange = components['schemas']['EditSummaryDto']
export type RevisionComparison = components['schemas']['RevisionComparisonDto']
export type EditBasis = components['schemas']['EditBasisDto']
export type EditOpinion = components['schemas']['EditOpinionDto']
export type Withdrawal = components['schemas']['WithdrawalDto']

export function changeLines(change: {
  summary: string
  entries: { label: string; summary: string | null }[]
}): { entry: string | null; text: string }[] {
  const parts = change.entries.filter(entry => entry.summary)
  if (new Set(parts.map(entry => entry.summary)).size < 2)
    return [{ entry: null, text: change.summary }]
  return parts.map(entry => ({ entry: entry.label, text: entry.summary ?? '' }))
}

export function shownEntries<T extends { type: string }>(entries: T[]): T[] {
  return entries.filter(entry => entry.type !== 'CHARACTER')
}

export const CHANGE_FILTERS = ['all', 'unchecked', 'mine', 'watched'] as const
export type ChangeFilter = (typeof CHANGE_FILTERS)[number]

export const CHANGE_TITLES: Record<ChangeFilter, MessageKey> = {
  all: 'wiki.changes.filter.all',
  unchecked: 'wiki.changes.filter.unchecked',
  mine: 'wiki.changes.filter.mine',
  watched: 'wiki.changes.filter.watched',
}

export const CHANGES_PAGE_SIZE = 30

export const CHANGE_PARTS_PAGE_SIZE = 20

export interface ChangesState {
  f: ChangeFilter
  page: number
  page_size: number
}

function readString(value: unknown): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value
  return typeof raw === 'string' ? raw : undefined
}

export function readChangesQuery(query: Record<string, unknown>): ChangesState {
  const f = readString(query.f)
  const page = Number(readString(query.page))
  return {
    f: CHANGE_FILTERS.includes(f as ChangeFilter) ? (f as ChangeFilter) : 'all',
    page: Number.isInteger(page) && page > 0 ? page : 1,
    page_size: CHANGES_PAGE_SIZE,
  }
}

export function changesQuery(state: Pick<ChangesState, 'f' | 'page'>): Record<string, string> {
  return {
    ...(state.f === 'all' ? {} : { f: state.f }),
    ...(state.page > 1 ? { page: String(state.page) } : {}),
  }
}

function search(state: ChangesState): string {
  const query = new URLSearchParams(changesQuery(state)).toString()
  return query ? `?${query}` : ''
}

export function changesBff(state: ChangesState): `/api/pages/${string}` {
  return `/api/pages/create/wiki/changes${search(state)}` as `/api/pages/${string}`
}

export function changesRoute(state: ChangesState, edit?: number): string {
  return `/create/wiki/changes${edit ? `/${edit}` : ''}${search(state)}`
}
