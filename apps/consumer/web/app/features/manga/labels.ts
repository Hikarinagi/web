import { codeText } from '~/utils/i18n'

export function mangaProducerRoleLabel(value: string | null | undefined) {
  return codeText('mangaProducerRole', value) ?? value ?? ''
}
