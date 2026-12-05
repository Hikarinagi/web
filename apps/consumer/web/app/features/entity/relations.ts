import type { components } from '@hikarinagi/api-contract/v3'
import type { MessageKey } from '~~/i18n/keys'
import { translate } from '~/utils/i18n'
import { topVotedMedia } from '~/utils/media/image'
import { characterPath } from '~/features/character/appearances'
import type { EntityKind, VoiceCardItem, WorkCardItem } from './entity'
import { producerLnRelationLabel, workYear } from './labels'
import { roleLabel } from '~/features/entry/role'
import { mangaProducerRoleLabel } from '~/features/manga/labels'
import { characterRoleLabel } from '~/labels/work'

type GalgameSummary = components['schemas']['GalgameSummaryDto']
type LightNovelSummary = components['schemas']['LightNovelSummaryDto']
type MangaSummary = components['schemas']['MangaSummaryDto']
type PersonGalgameRel = components['schemas']['PersonGalgameRelationDto']
type CharacterGalgameRel = components['schemas']['CharacterGalgameRelationDto']
type ProducerGalgameRel = components['schemas']['ProducerGalgameRelationDto']
type PersonLnRel = components['schemas']['PersonLightNovelRelationDto']
type CharacterLnRel = components['schemas']['CharacterLightNovelRelationDto']
type ProducerLnRel = components['schemas']['ProducerLightNovelRelationDto']
type PersonCharacterRel = components['schemas']['PersonCharacterRelationDto']
type PersonMangaRel = components['schemas']['PersonMangaRelationDto']

export interface CharacterMangaRelationItem {
  role: components['schemas']['CharacterRole']
  manga: MangaSummary
}

export interface ProducerMangaRelationItem {
  role: components['schemas']['MangaProducerRole']
  note: string
  manga: MangaSummary
}

export type WorkVariant =
  | 'person-galgame'
  | 'character-galgame'
  | 'producer-galgame'
  | 'person-light-novel'
  | 'character-light-novel'
  | 'producer-light-novel'
  | 'person-manga'
  | 'character-manga'
  | 'producer-manga'

function galgameCard(
  galgame: GalgameSummary,
  rolePill: string | null,
  cv: WorkCardItem['cv'],
): WorkCardItem {
  return {
    to: `/galgames/${galgame.id}`,
    cover: topVotedMedia(galgame.covers),
    title: galgame.trans_title || galgame.origin_title,
    year: workYear(galgame.release_date),
    rolePill,
    cv,
    subtitle: null,
    aspect: 'galgame',
  }
}

function lightNovelCard(lightNovel: LightNovelSummary, rolePill: string | null): WorkCardItem {
  return {
    to: `/light-novels/${lightNovel.id}`,
    cover: topVotedMedia(lightNovel.covers),
    title: lightNovel.name_cn || lightNovel.name,
    year: workYear(lightNovel.publication_date),
    rolePill,
    cv: null,
    subtitle: null,
    aspect: 'light_novel',
  }
}

function mangaCard(manga: MangaSummary, rolePill: string | null): WorkCardItem {
  return {
    to: `/mangas/${manga.id}`,
    cover: topVotedMedia(manga.covers),
    title: manga.name_cn || manga.name,
    year: workYear(manga.publication_date),
    rolePill,
    cv: null,
    subtitle: null,
    aspect: 'manga',
  }
}

function cvLinks(actors: { id: number; name: string; trans_name: string | null }[]) {
  const list = actors.map(actor => ({ id: actor.id, name: actor.trans_name || actor.name }))
  return list.length ? list : null
}

export function mapWorkItems(items: readonly unknown[], variant: WorkVariant): WorkCardItem[] {
  switch (variant) {
    case 'person-galgame':
      return (items as PersonGalgameRel[]).map(item =>
        galgameCard(
          item.galgame,
          item.codes.length ? item.codes.map(code => roleLabel(code, 'GAME')).join(' / ') : null,
          null,
        ),
      )
    case 'character-galgame':
      return (items as CharacterGalgameRel[]).map(item =>
        galgameCard(item.galgame, characterRoleLabel(item.role), cvLinks(item.actors)),
      )
    case 'producer-galgame':
      return (items as ProducerGalgameRel[]).map(item => galgameCard(item.galgame, null, null))
    case 'person-light-novel':
      return (items as PersonLnRel[]).map(item =>
        lightNovelCard(
          item.light_novel,
          item.codes.length ? item.codes.map(code => roleLabel(code, 'SERIES')).join(' / ') : null,
        ),
      )
    case 'character-light-novel':
      return (items as CharacterLnRel[]).map(item =>
        lightNovelCard(item.light_novel, characterRoleLabel(item.role)),
      )
    case 'producer-light-novel':
      return (items as ProducerLnRel[]).map(item =>
        lightNovelCard(item.light_novel, producerLnRelationLabel(item.relation)),
      )
    case 'person-manga':
      return (items as PersonMangaRel[]).map(item =>
        mangaCard(
          item.manga,
          item.codes.length ? item.codes.map(code => roleLabel(code, 'SERIES')).join(' / ') : null,
        ),
      )
    case 'character-manga':
      return (items as CharacterMangaRelationItem[]).map(item =>
        mangaCard(item.manga, characterRoleLabel(item.role)),
      )
    case 'producer-manga':
      return (items as ProducerMangaRelationItem[]).map(item =>
        mangaCard(item.manga, mangaProducerRoleLabel(item.role)),
      )
  }
}

export function mapVoiceItems(items: readonly unknown[]): VoiceCardItem[] {
  return (items as PersonCharacterRel[]).map(item => {
    const titles = item.galgames.map(galgame => galgame.trans_title || galgame.origin_title)
    const preview = titles.slice(0, 2).join(' / ')
    const [first] = item.galgames
    return {
      to: characterPath(item.character.id, first ? { kind: 'galgame', id: first.id } : null),
      image: item.character.image ?? null,
      name: item.character.trans_name || item.character.name,
      sub:
        titles.length === 1
          ? translate('entity.voice.from', { preview })
          : titles.length > 1
            ? translate(titles.length > 2 ? 'entity.voice.appearsMore' : 'entity.voice.appears', {
                count: titles.length,
                preview,
              })
            : null,
    }
  })
}

export type RelationMode = 'work' | 'voice'

export interface RelationConfig {
  title: MessageKey
  mode: RelationMode
  variant?: WorkVariant
  unit?: string
}

export const ENTITY_RELATION_CONFIG: Record<EntityKind, Record<string, RelationConfig>> = {
  person: {
    galgames: {
      title: 'entity.relation.personGalgames',
      mode: 'work',
      variant: 'person-galgame',
      unit: 'Galgame',
    },
    'light-novels': {
      title: 'entity.relation.personLightNovels',
      mode: 'work',
      variant: 'person-light-novel',
    },
    mangas: { title: 'entity.relation.personMangas', mode: 'work', variant: 'person-manga' },
    characters: { title: 'entity.relation.personCharacters', mode: 'voice' },
  },
  character: {
    galgames: {
      title: 'common.appearances',
      mode: 'work',
      variant: 'character-galgame',
      unit: 'Galgame',
    },
    'light-novels': {
      title: 'entity.relation.characterLightNovels',
      mode: 'work',
      variant: 'character-light-novel',
    },
    mangas: { title: 'entity.relation.characterMangas', mode: 'work', variant: 'character-manga' },
  },
  producer: {
    galgames: {
      title: 'common.relatedWorks',
      mode: 'work',
      variant: 'producer-galgame',
      unit: 'Galgame',
    },
    'light-novels': {
      title: 'entity.relation.producerLightNovels',
      mode: 'work',
      variant: 'producer-light-novel',
    },
    mangas: { title: 'entity.relation.producerMangas', mode: 'work', variant: 'producer-manga' },
  },
}
