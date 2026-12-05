import type { EntityLabel } from './entity'

const PLACEHOLDER_VALUES = new Set(['未知', '暂无', '暂無', '无', '-', ''])

export const PERSON_META_KEYS = ['生日', '出生地', '事务所']

export function labelValue(labels: EntityLabel[] | null | undefined, key: string): string | null {
  const value = labels?.find(label => label.key === key)?.value?.trim()
  return value && !PLACEHOLDER_VALUES.has(value) ? value : null
}
