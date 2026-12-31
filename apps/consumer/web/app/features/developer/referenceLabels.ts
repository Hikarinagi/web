import type { MessageKey } from '~~/i18n/keys'

const TAG_TITLE: Record<string, MessageKey> = {
  'catalog-works': 'developer.domain.works',
  'catalog-entities': 'developer.domain.entities',
  'catalog-find': 'developer.domain.find',
  'catalog-sync': 'developer.domain.sync',
  'user-profile': 'developer.domain.profile',
  'user-records': 'developer.domain.status',
  'user-collections': 'developer.domain.collection',
  'user-recommendations': 'developer.domain.recommendation',
  open: 'developer.domain.catalog',
  'open-user-profile': 'developer.domain.profile',
  'open-user-rate': 'developer.domain.status',
  'open-user-collection': 'developer.domain.collection',
}

const STATUS_LABEL: Record<string, MessageKey> = {
  '200': 'developer.reference.status.ok',
  '201': 'developer.reference.status.created',
  '204': 'developer.reference.status.noContent',
}

export function referenceTagTitle(tag: string): string {
  const key = TAG_TITLE[tag]
  return key ? translate(key) : tag
}

export function referenceStatusLabel(code: string): string {
  const key = STATUS_LABEL[code]
  return key ? translate(key) : ''
}

export function methodClass(method: string): string {
  if (method === 'GET') return 'text-accent-text'
  if (method === 'DELETE') return 'text-danger-text'
  return 'text-warning-text'
}
