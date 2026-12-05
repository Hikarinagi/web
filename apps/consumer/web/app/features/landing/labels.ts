import type { ApiData } from '@hikarinagi/api-contract/v3'
import { mangaChapterLabel, type VolumeSetRef } from '@hikarinagi/shared'
import { getLightNovelVolumeLabel } from '~/utils/media/light-novel'
import type { MessageKey } from '~~/i18n/keys'

type LandingReason = ApiData<'/api/v3/landing/galgames/feed', 'get'>['items'][number]['reason']
type LandingChapter = NonNullable<
  ApiData<'/api/v3/landing/mangas', 'get'>['hot'][number]['chapter']
>
type NovelReading = ApiData<'/api/v3/reader/me/reading', 'get'>['items'][number]

export type LandingKind = 'galgame' | 'light_novel' | 'manga'

const ACCLAIMED = {
  galgame: 'landing.acclaimed.galgame',
  light_novel: 'landing.acclaimed.lightNovel',
  manga: 'landing.acclaimed.manga',
} satisfies Record<LandingKind, MessageKey>

const WEEKDAYS = [
  'common.weekdayShort.sun',
  'common.weekdayShort.mon',
  'common.weekdayShort.tue',
  'common.weekdayShort.wed',
  'common.weekdayShort.thu',
  'common.weekdayShort.fri',
  'common.weekdayShort.sat',
] satisfies MessageKey[]

export function dayLabel(date: string) {
  const [, month, day] = date.split('-').map(Number)
  return translate('time.monthDay', { month, day })
}

export function weekdayLabel(date: string) {
  return translate('landing.weekday', {
    day: translate(WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()]!),
  })
}

export function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000)
}

export function relativeDay(date: string, today: string) {
  const diff = daysBetween(date, today)
  return diff === 0
    ? translate('common.today')
    : diff === 1
      ? translate('common.yesterday')
      : dayLabel(date)
}

export function yenLabel(amount: string) {
  return translate('common.yen', {
    amount: Math.round(Number(amount)).toLocaleString('en-US'),
  })
}

export function chapterLabel(
  chapter:
    | (Pick<LandingChapter, 'type' | 'number' | 'title'> &
        Partial<Pick<LandingChapter, 'volume_number' | 'volume_set'>>)
    | null
    | undefined,
) {
  if (!chapter) return ''
  const type = chapter.type.toLowerCase()
  const number = chapter.number?.replace(/^0+(?=\d)/, '') ?? null
  if (type === 'volume')
    return mangaChapterLabel({
      chapter_type: 'VOLUME',
      chapter_number: null,
      volume_number:
        chapter.volume_number ?? (number && /^\d+$/.test(number) ? Number(number) : null),
      title: chapter.title,
      volume_set: chapter.volume_set ?? null,
    })
  if (type === 'serialization' && number)
    return /^\d+(\.\d+)?$/.test(number) ? translate('common.chapterNumber', { number }) : number
  if (chapter.title) return chapter.title
  return type === 'extra' ? translate('common.volumeType.EXTRA') : ''
}

export function volumeLabel(volume: {
  title: string | null
  number: string | null
  volume_set?: Pick<VolumeSetRef, 'name' | 'original'> | null
}) {
  const set = volume.volume_set && !volume.volume_set.original ? `${volume.volume_set.name} ` : ''
  if (volume.number && /^\d+(\.\d+)?$/.test(volume.number))
    return translate('common.volumeOf', { set, number: volume.number })
  return volume.title ?? (volume.number ? `${set}${volume.number}` : '')
}

export function novelReading(item: NovelReading) {
  const number = item.current_volume_number
  if (number && item.current_volume_set?.original === false)
    return {
      note: translate('landing.readTo', {
        volume: getLightNovelVolumeLabel({
          volume_label: null,
          volume_number: number,
          volume_set: item.current_volume_set,
        }),
      }),
      progress: undefined,
    }
  if (number && item.total_volumes)
    return {
      note: translate('landing.readProgress', { number, total: item.total_volumes }),
      progress: Math.min(1, number / item.total_volumes),
    }
  return { note: item.current_volume_title ?? '', progress: undefined }
}

export function reasonLabel(reason: LandingReason, kind: LandingKind) {
  if (reason.kind === 'SIMILAR' && reason.ref)
    return translate('landing.similar', { title: reason.ref.title })
  return translate(reason.kind === 'ACCLAIMED' ? ACCLAIMED[kind] : 'landing.hotThisWeek')
}
