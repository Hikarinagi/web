import { codeText, translate } from '~/utils/i18n'
import type { MessageKey } from '~~/i18n/keys'
import type {
  CharacterDetail,
  EntityDetail,
  EntityKind,
  EntityMedia,
  PersonDetail,
  ProducerDetail,
} from './entity'
import { PERSON_META_KEYS, labelValue } from './infobox'

const TYPE_KEYS: Record<EntityKind, MessageKey> = {
  person: 'common.kind.person',
  character: 'common.kind.character',
  producer: 'common.kind.producer',
}

export function entityTypeLabel(kind: EntityKind): string {
  return translate(TYPE_KEYS[kind])
}

export function heroTypeLabel(kind: EntityKind, entity: EntityDetail): string {
  if (kind !== 'producer') return translate(TYPE_KEYS[kind])
  const type = (entity as ProducerDetail).type
  return (
    (type !== 'INDIVIDUAL' && codeText('producerType', type)) || translate('common.kind.producer')
  )
}

export function entityTitle(kind: EntityKind, entity: EntityDetail): string {
  if (kind === 'producer') return entity.name
  return (entity as PersonDetail).trans_name || entity.name
}

export function entitySubName(kind: EntityKind, entity: EntityDetail): string | null {
  if (kind === 'producer') return null
  const title = entityTitle(kind, entity)
  return entity.name && entity.name !== title ? entity.name : null
}

export function entityImage(kind: EntityKind, entity: EntityDetail): EntityMedia | null {
  if (kind === 'producer') return (entity as ProducerDetail).logo
  return (entity as PersonDetail).image
}

export function entityGender(entity: EntityDetail) {
  return 'gender_code' in entity ? entity.gender_code : null
}

export function entityHeroMeta(kind: EntityKind, entity: EntityDetail): string[] {
  if (kind === 'producer') {
    const producer = entity as ProducerDetail
    return [
      producer.country,
      producer.established
        ? translate('entity.hero.established', { established: producer.established })
        : null,
    ].filter((part): part is string => Boolean(part))
  }

  if (kind === 'character') {
    const c = entity as CharacterDetail
    const birthday =
      c.birthday_month != null
        ? c.birthday_day != null
          ? translate('entity.hero.birthday', { month: c.birthday_month, day: c.birthday_day })
          : translate('entity.hero.birthMonth', { month: c.birthday_month })
        : null
    return [
      birthday,
      c.blood_type ? translate('entity.hero.bloodType', { bloodType: c.blood_type }) : null,
      c.height != null ? `${c.height}cm` : null,
    ].filter((part): part is string => Boolean(part))
  }

  return PERSON_META_KEYS.map(key => labelValue(entity.labels, key)).filter(
    (part): part is string => Boolean(part),
  )
}

export function cleanAliases(
  aliases: string[] | null | undefined,
  max = 6,
): { shown: string[]; overflow: number } {
  const cleaned = (aliases ?? []).filter(alias => alias && alias.length <= 24)
  return { shown: cleaned.slice(0, max), overflow: Math.max(0, cleaned.length - max) }
}
