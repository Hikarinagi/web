import type { WorkingValue } from './working'

const live = (item: WorkingValue) => item.state !== 'removed' && item.state !== 'moved_out'

export function repeatedCredits(items: WorkingValue[]): Set<number> {
  const key = (value: WorkingValue['value']) =>
    [
      value.code ?? '',
      value.target?.id ?? (value.text ?? '').trim(),
      (value.song ?? '').trim(),
      value.song_kind ?? '',
      (value.part ?? '').trim(),
      value.versions
        .map(item => item.id)
        .sort((a, b) => a - b)
        .join(','),
    ].join('|')
  const seen = new Map<string, number[]>()
  for (const item of items.filter(live))
    seen.set(key(item.value), [...(seen.get(key(item.value)) ?? []), item.id])
  return new Set([...seen.values()].filter(ids => ids.length > 1).flat())
}

export function creditSections(items: WorkingValue[], roles: readonly string[]) {
  const groups = new Map<string, WorkingValue[]>()
  for (const item of items) {
    const code = item.value.code ?? ''
    groups.set(code, [...(groups.get(code) ?? []), item])
  }
  const order = [...roles, ...[...groups.keys()].filter(code => code && !roles.includes(code)), '']
  return order.flatMap(code => {
    const list = groups.get(code)
    return list ? [{ code, items: list }] : []
  })
}

export function splitColumns<T extends { items: unknown[] }>(sections: T[]): T[][] {
  const weights = sections.map(section => section.items.length + 1)
  const half = weights.reduce((sum, weight) => sum + weight, 0) / 2
  let split = 0
  let closest = Number.POSITIVE_INFINITY
  let sum = 0
  for (let index = 0; index <= sections.length; index++) {
    if (Math.abs(sum - half) < closest) {
      closest = Math.abs(sum - half)
      split = index
    }
    sum += weights[index] ?? 0
  }
  return [sections.slice(0, split), sections.slice(split)].filter(column => column.length)
}
