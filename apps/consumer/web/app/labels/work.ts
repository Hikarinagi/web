import { codeText, tryTranslate } from '~/utils/i18n'

export function characterRoleLabel(value: string | null | undefined) {
  return codeText('characterRole', value) ?? value ?? ''
}

export function getVolumeTypeLabel(value: string) {
  return tryTranslate(`common.volumeType.${value}`) ?? value
}

export function getLightNovelPersonRelationLabel(value: string) {
  return tryTranslate(`common.lnPersonRelation.${value}`) ?? value
}

export function getLightNovelProducerRelationLabel(value: string) {
  return tryTranslate(`common.lnProducerRelation.${value}`) ?? value
}

export function getNovelRelationLabel(value: string) {
  return tryTranslate(`common.novelRelation.${value}`) ?? value
}
