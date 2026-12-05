import type { TagCondition } from '~/features/browse/tag-groups'
import { FIRST_YEAR, type YearRange } from '~/features/browse/years'

export function rangeText(range: YearRange): string {
  if (range.from === range.to) return translate('browse.year.single', { year: range.from })
  if (range.from <= FIRST_YEAR) return translate('browse.year.before', { year: range.to })
  return translate('browse.year.span', { from: range.from, to: range.to })
}

export function tagConditionLabel(condition: TagCondition, nameOf: (id: number) => string): string {
  const names = condition.ids.map(nameOf)
  if (condition.any) return names.join(translate('browse.tag.or'))
  if (condition.excluded)
    return names.length > 1
      ? translate('browse.tag.notAll', { names: names.join(translate('common.listSeparator')) })
      : translate('browse.tag.not', { name: names[0] ?? '' })
  return names[0] ?? ''
}
