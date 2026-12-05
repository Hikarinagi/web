import type { components } from '@hikarinagi/api-contract/v3'
import type { MessageKey } from '~~/i18n/keys'

const ROLE_LABEL: Record<string, MessageKey> = {
  DIRECTOR: 'recommend.role.DIRECTOR',
  SCENARIO: 'recommend.role.SCENARIO',
  CHARACTER_DESIGN: 'recommend.role.CHARACTER_DESIGN',
  ORIGINAL_ART: 'recommend.role.ORIGINAL_ART',
  MUSIC: 'recommend.role.MUSIC',
}

export function recommendSub(item: {
  maker: string | null
  reason: components['schemas']['RecommendReasonDto'] | null
}) {
  const { reason } = item
  if (reason?.kind === 'TAG') return translate('recommend.sameTag', { name: reason.name })
  const role = reason?.role ? ROLE_LABEL[reason.role] : undefined
  if (reason && role)
    return translate('recommend.sameRole', { role: translate(role), name: reason.name })
  return item.maker ?? translate('recommend.alsoViewed')
}
