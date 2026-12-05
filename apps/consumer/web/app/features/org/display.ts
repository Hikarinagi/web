import type { components } from '@hikarinagi/api-contract/v3'
import { translate } from '~/utils/i18n'
import { topVotedMedia } from '~/utils/media/image'
import { groupCode, today, type OrgWork } from './works'

type Schemas = components['schemas']

const dayOf = (value: string | null | undefined) => value?.slice(0, 10) ?? null

export function orgWork(
  item: Schemas['EntityWorkDto'] &
    Partial<Pick<Schemas['ProducerWorkDto'], 'people' | 'volume_count'>>,
): OrgWork | null {
  const people = item.people ?? []
  const volumes = item.volume_count ?? null
  if (item.galgame)
    return {
      kind: 'game',
      id: item.galgame.id,
      title: item.galgame.trans_title || item.galgame.origin_title,
      original: item.galgame.origin_title,
      cover: topVotedMedia(item.galgame.covers),
      date: dayOf(item.galgame.release_date),
      precision: item.galgame.release_date_precision,
      roles: item.codes,
      rating: item.rating,
      volumes: null,
      label: null,
      people,
      authors: '',
    }
  if (item.light_novel)
    return {
      kind: 'novel',
      id: item.light_novel.id,
      title: item.light_novel.name_cn || item.light_novel.name,
      original: item.light_novel.name,
      cover: topVotedMedia(item.light_novel.covers),
      date: dayOf(item.light_novel.publication_date),
      precision: item.light_novel.publication_date_precision,
      roles: item.codes,
      rating: item.rating,
      volumes,
      label: item.light_novel.bunko,
      people: [],
      authors: item.light_novel.author?.name ?? '',
    }
  if (item.manga)
    return {
      kind: 'manga',
      id: item.manga.id,
      title: item.manga.name_cn || item.manga.name,
      original: item.manga.name,
      cover: topVotedMedia(item.manga.covers),
      date: dayOf(item.manga.publication_date),
      precision: item.manga.publication_date_precision,
      roles: item.codes,
      rating: item.rating,
      volumes,
      label: null,
      people,
      authors: people.map(person => person.name).join(translate('common.listSeparator')),
    }
  return null
}

export const orgWorks = (items: Parameters<typeof orgWork>[0][]) =>
  items.flatMap(item => orgWork(item) ?? [])

export function orgGroups(stats: Schemas['ProducerStatsDto'], label: (code: string) => string) {
  return stats.groups.map(group => ({
    code: groupCode(group),
    label:
      group.kind === 'galgame'
        ? label(group.code ?? '')
        : group.kind === 'light_novel'
          ? translate('common.kind.lightNovel')
          : translate('common.kind.manga'),
    count: group.count,
  }))
}

export function spanText(first: string | null, last: string | null) {
  return first && last
    ? translate('org.span', { first: first.slice(0, 4), last: last.slice(0, 4) })
    : null
}

export function workMonth(date: string | null) {
  if (!date) return translate('org.dateUnknown')
  const [year, month, day] = date.split('-')
  const now = today()
  if (date <= now) return translate('time.yearMonth', { year, month: Number(month) })
  return year === now.slice(0, 4)
    ? translate('org.releaseDay', { month: Number(month), day: Number(day) })
    : translate('org.releaseMonth', { year, month: Number(month) })
}

export const peopleNames = (work: OrgWork, code: string) =>
  work.people
    .filter(person => person.code === code)
    .map(person => person.name)
    .join(translate('common.listSeparator'))
