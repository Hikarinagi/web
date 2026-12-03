import type { LocationQuery } from 'vue-router'
import { ENTRY_PARTS, GAME_PARTS, SERIES_PARTS, type EditorPart } from './parts'
import type { EditableEntry } from './draft'

const PANELS = [
  'protect',
  'restore',
  'preview',
  'undo',
  'relation',
  'series',
  'adaptation',
  'parent',
  'child',
  'member',
] as const
export type EditorPanel = (typeof PANELS)[number]

export function partsOf(type: EditableEntry['type']): readonly EditorPart[] {
  if (type === 'GAME') return GAME_PARTS
  if (type === 'SERIES') return SERIES_PARTS
  return ENTRY_PARTS
}

function single(value: LocationQuery[string] | undefined) {
  const raw = Array.isArray(value) ? value[0] : value
  return typeof raw === 'string' ? raw : null
}

function idOf(value: LocationQuery[string] | undefined) {
  const id = Number(single(value))
  return Number.isInteger(id) && id > 0 ? id : null
}

export function sideOf(query: LocationQuery): number[] {
  return (single(query.side) ?? '')
    .split('~')
    .filter(Boolean)
    .map(Number)
    .filter(id => Number.isInteger(id) && id !== 0)
}

export function sideQuery(ids: number[]): string | null {
  return ids.length ? ids.join('~') : null
}

export type EditorPick =
  { kind: 'cast' } | { kind: 'character'; appearance: number } | { kind: 'person'; value: number }

export function pickOf(query: LocationQuery): EditorPick | null {
  const raw = single(query.pick) ?? ''
  if (raw === 'cast') return { kind: 'cast' }
  const [kind, rest] = raw.split('.')
  const id = Number(rest)
  if (!Number.isInteger(id) || id === 0) return null
  if (kind === 'character') return { kind, appearance: id }
  if (kind === 'person') return { kind, value: id }
  return null
}

export function pickQuery(pick: EditorPick | null): string | null {
  if (!pick) return null
  if (pick.kind === 'cast') return 'cast'
  return pick.kind === 'character' ? `character.${pick.appearance}` : `person.${pick.value}`
}

export function editorPath(type: EditableEntry['type'], segments: string[], query: LocationQuery) {
  const parts = partsOf(type)
  const part = parts.find(item => item.key === segments[0])?.key ?? parts[0]!.key
  const selection = (segments[0] === part ? segments.slice(1) : [])
    .map(Number)
    .filter(Number.isInteger)
  const panel = PANELS.find(item => item === single(query.panel)) ?? null
  return {
    part,
    selection,
    panel,
    edit: panel === 'undo' ? idOf(query.edit) : null,
    segments,
  }
}
