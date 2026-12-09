import type { VolumeSetRef } from './volume-set'

export type MangaChapterKind = 'SERIALIZATION' | 'EXTRA' | 'ONESHOT' | 'VOLUME'

export type MangaReadingUnit = 'chapter' | 'volume' | 'extra'

export interface MangaChapterLabelSource {
  chapter_type: MangaChapterKind
  chapter_number: string | null
  volume_number: number | null
  title: string | null
  ordinal?: number | null
  volume_set?: VolumeSetRef | null
}

export const MANGA_READING_UNITS: readonly MangaReadingUnit[] = ['chapter', 'volume', 'extra']

export const MANGA_READING_UNIT_NAME: Record<MangaReadingUnit, string> = {
  chapter: '单话',
  volume: '单行本',
  extra: '番外',
}

export const MANGA_READING_UNIT_NOUN: Record<MangaReadingUnit, string> = {
  chapter: '话',
  volume: '卷',
  extra: '篇',
}

export function mangaReadingUnit(type: MangaChapterKind): MangaReadingUnit {
  if (type === 'VOLUME') return 'volume'
  if (type === 'EXTRA') return 'extra'
  return 'chapter'
}

export function mangaChapterNumber(value: string): string {
  const text = value.trim()
  const match = /^0*(\d+)(\.\d+)?$/.exec(text)
  return match ? `${match[1]}${match[2] ?? ''}` : text
}

function suffix(ordinal: number | null | undefined): string {
  return ordinal && ordinal > 1 ? `（${ordinal}）` : ''
}

export function mangaChapterLabel(item: MangaChapterLabelSource): string {
  const title = item.title?.trim()
  const unit = mangaReadingUnit(item.chapter_type)
  if (unit === 'volume') {
    const set = item.volume_set && !item.volume_set.original ? `${item.volume_set.name} ` : ''
    const tail = suffix(item.ordinal)
    if (item.volume_number != null) return `${set}第 ${item.volume_number} 卷${tail}`
    return `${set}${title || '单行本'}${tail}`
  }
  if (unit === 'chapter' && item.chapter_number) {
    return `第 ${mangaChapterNumber(item.chapter_number)} 话${suffix(item.ordinal)}`
  }
  return `${title || '番外'}${suffix(item.ordinal)}`
}

export function mangaChapterHeading(item: MangaChapterLabelSource): string {
  const label = mangaChapterLabel(item)
  const title = item.title?.trim()
  if (!title || mangaReadingUnit(item.chapter_type) === 'extra') return label
  if (mangaChapterLabel({ ...item, volume_set: null }).startsWith(title)) return label
  return `${label}　${title}`
}

function escaped(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function mangaChapterTitle(
  raw: string | null | undefined,
  item: Pick<MangaChapterLabelSource, 'chapter_type' | 'chapter_number' | 'volume_number'>,
): string | null {
  const text = raw?.trim()
  if (!text) return null
  const unit = mangaReadingUnit(item.chapter_type)
  if (unit === 'extra') return text
  const number =
    unit === 'volume'
      ? item.volume_number === null
        ? null
        : String(item.volume_number)
      : item.chapter_number
  if (number === null) return text
  const digits = escaped(mangaChapterNumber(number))
  const label = new RegExp(
    `^(?:(?:第\\s*)?0*${digits}\\s*(?:话|話|回|卷|巻|集)?|(?:ch(?:apter)?|ep|vol(?:ume)?)\\.?\\s*0*${digits})$`,
    'i',
  )
  return label.test(text.normalize('NFKC').replace(/\s+/g, ' ')) ? null : text
}
