import type { components } from '@hikarinagi/api-contract/v3'
import type {
  ArticleCardSummary,
  CharacterCardSummary,
  GalgameCardSummary,
  GalgameRateCardSummary,
  LightNovelCardSummary,
  LightNovelRateCardSummary,
  LightNovelVolumeCardSummary,
  LotteryCardSummary,
  MangaCardSummary,
  MangaRateCardSummary,
  PersonCardSummary,
  PostCardSummary,
  ProducerCardSummary,
} from '~/components/hikari-content/composables/useContentSummaries'
import { topVotedMedia, type HikariImageSource } from '~/utils/media/image'
import { displayName } from '~/utils/user'
import type { EntityCardType } from './types'

type Schemas = components['schemas']

export const SEARCH_PAGE_SIZE = 6

interface PickedDisplay {
  title: string
  subtitle: string | null
  cover: HikariImageSource
  meta: string[] | null
}

interface PickedEntityShape<K extends EntityCardType, S> {
  kind: K
  entity_id: number
  display: PickedDisplay
  summary: S
}

export type PickedEntity =
  | PickedEntityShape<'galgame', GalgameCardSummary>
  | PickedEntityShape<'light_novel', LightNovelCardSummary>
  | PickedEntityShape<'light_novel_volume', LightNovelVolumeCardSummary>
  | PickedEntityShape<'manga', MangaCardSummary>
  | PickedEntityShape<'person', PersonCardSummary>
  | PickedEntityShape<'producer', ProducerCardSummary>
  | PickedEntityShape<'character', CharacterCardSummary>
  | PickedEntityShape<'article', ArticleCardSummary>
  | PickedEntityShape<'post', PostCardSummary>
  | PickedEntityShape<'galgame_rate', GalgameRateCardSummary>
  | PickedEntityShape<'light_novel_rate', LightNovelRateCardSummary>
  | PickedEntityShape<'manga_rate', MangaRateCardSummary>
  | PickedEntityShape<'lottery', LotteryCardSummary>

function yearOf(date: string | null | undefined): string | null {
  if (!date) return null
  const y = new Date(date).getFullYear()
  return Number.isFinite(y) ? String(y) : null
}

function topCover(
  covers: Array<{ media: Schemas['MediaAssetDto'] }> | undefined,
): Schemas['MediaAssetDto'] | null {
  return covers?.[0]?.media ?? null
}

function topWorkCover(
  covers: Array<{ votes?: number | null; media: Schemas['RatedMediaAssetDto'] }> | undefined,
) {
  return topVotedMedia(covers)
}

function metaParts(parts: Array<string | null | undefined>): string[] | null {
  const cleaned = parts.filter((p): p is string => typeof p === 'string' && p.length > 0)
  return cleaned.length > 0 ? cleaned : null
}

type PickedFor<K extends PickedEntity['kind']> = Extract<PickedEntity, { kind: K }>

function galgameMap(raw: Schemas['GalgameSummaryDto']): PickedFor<'galgame'> {
  const origin = raw.origin_title ?? null
  const title = raw.trans_title || origin || translate('common.untitled')
  const subtitle = raw.trans_title && origin && origin !== title ? origin : null
  const topProducerName = raw.producers?.[0]?.producer?.name ?? null
  const cover = topWorkCover(raw.covers)
  const summary: GalgameCardSummary = {
    id: raw.id,
    origin_title: raw.origin_title ?? '',
    trans_title: raw.trans_title ?? null,
    release_date: raw.release_date ?? null,
    nsfw: raw.nsfw,
    top_cover: cover,
    top_producer_name: topProducerName,
  }
  return {
    kind: 'galgame',
    entity_id: raw.id,
    display: {
      title,
      subtitle,
      cover,
      meta: metaParts(['Galgame', yearOf(raw.release_date as string | null), topProducerName]),
    },
    summary,
  }
}

function lightNovelMap(raw: Schemas['LightNovelSummaryDto']): PickedFor<'light_novel'> {
  const title = raw.name_cn || raw.name
  const subtitle = raw.name_cn ? raw.name : null
  const cover = topWorkCover(raw.covers)
  const summary: LightNovelCardSummary = {
    id: raw.id,
    name: raw.name,
    name_cn: raw.name_cn ?? null,
    publication_date: raw.publication_date ?? null,
    nsfw: raw.nsfw,
    top_cover: cover,
    author_name: raw.author?.name ?? null,
  }
  return {
    kind: 'light_novel',
    entity_id: raw.id,
    display: {
      title,
      subtitle,
      cover,
      meta: metaParts([
        translate('code.contentType.light_novel'),
        yearOf(raw.publication_date as string | null),
        raw.author?.name,
      ]),
    },
    summary,
  }
}

function lightNovelVolumeMap(
  raw: Schemas['LightNovelVolumeSummaryDto'],
): PickedFor<'light_novel_volume'> {
  const title =
    raw.name_cn ||
    raw.name ||
    raw.volume_label ||
    (raw.volume_number != null
      ? translate('common.volumeNumber', { number: raw.volume_number })
      : translate('common.untitled'))
  const series = raw.series?.name_cn || raw.series?.name || null
  const volumeTag =
    raw.volume_label ||
    (raw.volume_number != null
      ? translate('common.volumeNumber', { number: raw.volume_number })
      : null)
  const cover = raw.display_cover
  const summary: LightNovelVolumeCardSummary = {
    id: raw.id,
    name: raw.name,
    name_cn: raw.name_cn ?? null,
    volume_number: raw.volume_number ?? null,
    volume_label: raw.volume_label ?? null,
    publication_date: raw.publication_date ?? null,
    nsfw: raw.series.nsfw,
    top_cover: cover,
    series_name: series,
  }
  return {
    kind: 'light_novel_volume',
    entity_id: raw.id,
    display: {
      title,
      subtitle: series,
      cover,
      meta: metaParts([
        translate('common.entityCard.light_novel_volume'),
        volumeTag,
        yearOf(raw.publication_date as string | null),
      ]),
    },
    summary,
  }
}

function mangaMap(raw: Schemas['MangaSummaryDto']): PickedFor<'manga'> {
  const title = raw.name_cn || raw.name
  const subtitle = raw.name_cn ? raw.name : null
  const cover = topWorkCover(raw.covers)
  const summary: MangaCardSummary = {
    id: raw.id,
    name: raw.name,
    name_cn: raw.name_cn ?? null,
    publication_date: raw.publication_date ?? null,
    nsfw: raw.nsfw,
    top_cover: cover,
    author_name: null,
  }
  return {
    kind: 'manga',
    entity_id: raw.id,
    display: {
      title,
      subtitle,
      cover,
      meta: metaParts([
        translate('code.contentType.manga'),
        yearOf(raw.publication_date as string | null),
      ]),
    },
    summary,
  }
}

function personMap(raw: Schemas['EntitySummaryDto']): PickedFor<'person'> {
  const image: Schemas['MediaAssetDto'] | null = raw.cover
    ? { id: 0, src: raw.cover, width: null, height: null, thumb_hash: null }
    : null
  const summary: PersonCardSummary = { id: raw.id, name: raw.name, image }
  return {
    kind: 'person',
    entity_id: raw.id,
    display: {
      title: raw.name,
      subtitle: null,
      cover: raw.cover,
      meta: [translate('common.entityCard.person')],
    },
    summary,
  }
}

function producerMap(raw: Schemas['EntitySummaryDto']): PickedFor<'producer'> {
  const logo: Schemas['MediaAssetDto'] | null = raw.cover
    ? { id: 0, src: raw.cover, width: null, height: null, thumb_hash: null }
    : null
  const summary: ProducerCardSummary = { id: raw.id, name: raw.name, logo }
  return {
    kind: 'producer',
    entity_id: raw.id,
    display: {
      title: raw.name,
      subtitle: null,
      cover: raw.cover,
      meta: [translate('common.entityCard.producer')],
    },
    summary,
  }
}

function characterMap(raw: Schemas['EntitySummaryDto']): PickedFor<'character'> {
  const image: Schemas['MediaAssetDto'] | null = raw.cover
    ? { id: 0, src: raw.cover, width: null, height: null, thumb_hash: null }
    : null
  const summary: CharacterCardSummary = { id: raw.id, name: raw.name, image }
  return {
    kind: 'character',
    entity_id: raw.id,
    display: {
      title: raw.name,
      subtitle: null,
      cover: raw.cover,
      meta: [translate('common.entityCard.character')],
    },
    summary,
  }
}

function articleMap(raw: Schemas['ArticleSummaryDto']): PickedFor<'article'> {
  const sectionName = raw.sections?.[0]?.section?.name ?? null
  const summary: ArticleCardSummary = {
    id: raw.id,
    title: raw.title,
    cover: raw.cover ?? null,
    creator: raw.creator ?? null,
    top_section_name: sectionName,
  }
  return {
    kind: 'article',
    entity_id: raw.id,
    display: {
      title: raw.title,
      subtitle: raw.creator ? displayName(raw.creator) : null,
      cover: raw.cover?.src ?? null,
      meta: metaParts([translate('code.contentType.article'), sectionName]),
    },
    summary,
  }
}

function postMap(raw: Schemas['PostSummaryDto']): PickedFor<'post'> {
  const sectionName = raw.sections?.[0]?.section?.name ?? null
  const cover = topCover(raw.covers)
  const summary: PostCardSummary = {
    id: raw.id,
    title: raw.title,
    top_cover: cover,
    creator: raw.creator ?? null,
    top_section_name: sectionName,
  }
  return {
    kind: 'post',
    entity_id: raw.id,
    display: {
      title: raw.title,
      subtitle: raw.creator ? displayName(raw.creator) : null,
      cover: cover?.src ?? null,
      meta: metaParts([translate('code.contentType.post'), sectionName]),
    },
    summary,
  }
}

function galgameRateMap(raw: Schemas['GalgameRateCardSummaryResDto']): PickedFor<'galgame_rate'> {
  return {
    kind: 'galgame_rate',
    entity_id: raw.id,
    display: {
      title: raw.galgame_title || translate('common.untitledWork'),
      subtitle: null,
      cover: raw.galgame_cover,
      meta: metaParts([
        translate('common.entityCard.galgame_rate'),
        raw.rate != null ? translate('common.rate.score', { score: raw.rate }) : null,
      ]),
    },
    summary: raw,
  }
}

function lightNovelRateMap(
  raw: Schemas['LightNovelRateCardSummaryResDto'],
): PickedFor<'light_novel_rate'> {
  return {
    kind: 'light_novel_rate',
    entity_id: raw.id,
    display: {
      title: raw.light_novel_title || translate('common.untitledWork'),
      subtitle: null,
      cover: raw.light_novel_cover,
      meta: metaParts([
        translate('common.entityCard.light_novel_rate'),
        raw.rate != null ? translate('common.rate.score', { score: raw.rate }) : null,
      ]),
    },
    summary: raw,
  }
}

function mangaRateMap(raw: Schemas['MangaRateCardSummaryResDto']): PickedFor<'manga_rate'> {
  return {
    kind: 'manga_rate',
    entity_id: raw.id,
    display: {
      title: raw.manga_title || translate('common.untitledWork'),
      subtitle: null,
      cover: raw.manga_cover,
      meta: metaParts([
        translate('common.entityCard.manga_rate'),
        raw.rate != null ? translate('common.rate.score', { score: raw.rate }) : null,
      ]),
    },
    summary: raw,
  }
}

function lotteryMap(raw: LotteryCardSummary): PickedFor<'lottery'> {
  const lead = raw.prizes[0] ?? null
  const total = raw.prizes.reduce((sum, prize) => sum + prize.quantity, 0)
  return {
    kind: 'lottery',
    entity_id: raw.id,
    display: {
      title: raw.title,
      subtitle: lead ? translate('lottery.prize.summary', { name: lead.name, total }) : null,
      cover: lead?.image?.src ?? lead?.decoration?.image.src ?? null,
      meta: [translate('lottery.name')],
    },
    summary: raw,
  }
}

export async function searchEntities(
  type: EntityCardType,
  keyword: string,
): Promise<PickedEntity[]> {
  const query = { search: keyword, page: 1, page_size: SEARCH_PAGE_SIZE } as const
  switch (type) {
    case 'galgame': {
      const res = await hikariRequest('/api/v3/galgames', { query })
      return res.items.map(galgameMap)
    }
    case 'light_novel': {
      const res = await hikariRequest('/api/v3/light-novels', { query })
      return res.items.map(lightNovelMap)
    }
    case 'light_novel_volume': {
      const res = await hikariRequest('/api/v3/light-novel-volumes', { query })
      return res.items.map(lightNovelVolumeMap)
    }
    case 'manga': {
      const res = await hikariRequest('/api/v3/mangas', { query })
      return res.items.map(mangaMap)
    }
    case 'person': {
      const res = await hikariRequest('/api/v3/people', { query })
      return res.items.map(personMap)
    }
    case 'producer': {
      const res = await hikariRequest('/api/v3/producers', { query })
      return res.items.map(producerMap)
    }
    case 'character': {
      const res = await hikariRequest('/api/v3/characters', { query })
      return res.items.map(characterMap)
    }
    case 'article': {
      const res = await hikariRequest('/api/v3/articles', { query })
      return res.items.map(articleMap)
    }
    case 'post': {
      const res = await hikariRequest('/api/v3/posts', { query })
      return res.items.map(postMap)
    }
    case 'galgame_rate': {
      const res = await hikariRequest('/api/v3/user/me/rates/galgame/cards', { query })
      return res.items.map(galgameRateMap)
    }
    case 'light_novel_rate': {
      const res = await hikariRequest('/api/v3/user/me/rates/light-novel/cards', { query })
      return res.items.map(lightNovelRateMap)
    }
    case 'manga_rate': {
      const res = await hikariRequest('/api/v3/user/me/rates/manga/cards', { query })
      return res.items.map(mangaRateMap)
    }
    case 'lottery': {
      const res = await hikariRequest('/api/v3/lotteries', {
        query: { ...(keyword ? { q: keyword } : {}), page: 1, page_size: SEARCH_PAGE_SIZE },
      })
      return res.items.map(lotteryMap)
    }
  }
}
