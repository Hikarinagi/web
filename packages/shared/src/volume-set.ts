import { DEFAULT_LOCALE, SHARED_MESSAGES } from './locales'

export const VOLUME_SET_EDITIONS = [
  'TANKOBON',
  'COMPLETE',
  'REVISED',
  'BUNKO',
  'DELUXE',
  'DIGITAL',
  'SPLIT',
  'WIDE',
  'REPRINT',
  'COLOR',
  'OMNIBUS',
] as const

export type VolumeSetEdition = (typeof VOLUME_SET_EDITIONS)[number]

export interface VolumeSetRef {
  id: number
  name: string
  original: boolean
  edition: string | null
}

export interface VolumeSetNameSource {
  name: string | null
  edition: string | null
  original: boolean
  labels: { name: string }[]
  publishers: { name: string }[]
}

export function volumeSetName(set: VolumeSetNameSource): string {
  return (
    (set.edition
      ? SHARED_MESSAGES[DEFAULT_LOCALE].code.volumeSetEdition[set.edition as VolumeSetEdition]
      : undefined) ||
    set.name ||
    set.labels[0]?.name ||
    set.publishers[0]?.name ||
    (set.original ? '原版' : '其他版本')
  )
}

export function volumeSetKey(item: {
  volume_set?: Pick<VolumeSetRef, 'id' | 'original'> | null
}): number {
  return item.volume_set && !item.volume_set.original ? item.volume_set.id : 0
}
