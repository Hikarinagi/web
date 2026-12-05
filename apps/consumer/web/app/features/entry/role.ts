import type { components } from '@hikarinagi/api-contract/v3'
import { translate } from '~/utils/i18n'
import { creditRoleLabel } from './labels'

export function roleLabel(code: string, type: components['schemas']['EntryType'] | null): string {
  return code === 'PUBLISHER' && (type === 'BOOK' || type === 'VOLUME_SET' || type === 'SERIES')
    ? translate('common.facts.publisher')
    : creditRoleLabel(code)
}
