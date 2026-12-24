import type { components } from '@hikarinagi/api-contract/v3'
import type { EditPreview } from './draft'

type State = components['schemas']['StatementStateDto']
type EntryRef = components['schemas']['EntryRefDto']

export function stateValue(state: State, refs: EditPreview['refs']) {
  const ref = (id: number): EntryRef | null => refs.find(item => item.id === id) ?? null
  const { citations: _citations, target_id, versions, media_id: _media, ...rest } = state
  return {
    ...rest,
    target: target_id === null ? null : ref(target_id),
    versions: versions.flatMap(id => ref(id) ?? []),
  }
}

export function effectsOf(preview: EditPreview) {
  const entryOf = (id: number) => preview.entries.find(entry => entry.entry_id === id)
  const labelOf = (id: number) => {
    const entry = entryOf(id)
    return (
      entry?.label_before ||
      entry?.label_after ||
      preview.refs.find(item => item.id === id)?.label ||
      null
    )
  }
  const typeOf = (id: number) =>
    entryOf(id)?.type ?? preview.refs.find(item => item.id === id)?.type ?? null
  const stateOf = (id: number | null) => {
    if (id === null) return null
    for (const entry of preview.entries)
      for (const pair of entry.statements) {
        const state =
          pair.before?.id === id ? pair.before : pair.after?.id === id ? pair.after : null
        if (state) return stateValue(state, preview.refs)
      }
    const held = preview.merge_conflicts
      .flatMap(conflict => conflict.values)
      .find(state => state.id === id)
    return held ? stateValue(held, preview.refs) : null
  }
  return {
    merged: preview.merged.map(item => ({
      from: item.from,
      cause: item.cause,
      type: typeOf(item.into),
      fromLabel: labelOf(item.from),
      intoLabel: labelOf(item.into),
    })),
    withdrawn: preview.withdrawn.flatMap(item => {
      if (!item.reason) return []
      const value = stateOf(item.statement_id)
      return {
        statement: item.statement_id,
        reason: item.reason,
        entryLabel: labelOf(item.entry_id),
        type: entryOf(item.entry_id)?.type ?? null,
        property: value?.property ?? '',
        value,
        kept: stateOf(item.kept),
      }
    }),
    conflicts: preview.merge_conflicts.map(item => ({
      property: item.property,
      statements: item.statements,
      from: item.from,
      into: item.into,
      intoLabel: labelOf(item.into),
      type: entryOf(item.into)?.type ?? null,
    })),
  }
}
