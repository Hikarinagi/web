import { translate, tryTranslate } from '~/utils/i18n'
import type { MessageKey } from '~~/i18n/keys'

export function workYear(date: string | null | undefined): number | null {
  if (!date) return null
  const parsed = new Date(date)
  return Number.isNaN(parsed.getTime()) ? null : parsed.getFullYear()
}

const PRODUCER_LN_RELATION_KEYS: Record<string, MessageKey> = {
  publisher: 'common.lnProducerRelation.publisher',
  bunko: 'common.lnProducerRelation.bunko',
}

export function producerLnRelationLabel(relation: string): string {
  const key = PRODUCER_LN_RELATION_KEYS[relation]
  return key ? translate(key) : relation
}

export function producerRelationLabel(relation: string): string {
  return tryTranslate(`entity.producerRelation.${relation}`) ?? relation
}
