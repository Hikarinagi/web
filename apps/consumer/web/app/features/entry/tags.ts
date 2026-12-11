import type { MessageKey } from '~~/i18n/keys'

export type WorkTagResource = 'galgames' | 'light-novels' | 'mangas'

export interface WorkTag {
  id: number
  name: string
  likes: number
  mine: number
  proposed: boolean
  spoiler: boolean
}

export const TAG_REJECT_LABELS: Record<string, MessageKey> = {
  opinion: 'entry.tags.reject.opinion',
  comment: 'entry.tags.reject.comment',
  personal: 'entry.tags.reject.personal',
  rating: 'entry.tags.reject.rating',
  character: 'entry.tags.reject.character',
  brand: 'entry.tags.reject.brand',
  person: 'entry.tags.reject.person',
  year: 'entry.tags.reject.year',
  platform: 'entry.tags.reject.platform',
  field: 'entry.tags.reject.field',
  genre: 'entry.tags.reject.genre',
  status: 'entry.tags.reject.status',
  edition: 'entry.tags.reject.edition',
  relation: 'entry.tags.reject.relation',
  language: 'entry.tags.reject.language',
  audience: 'entry.tags.reject.audience',
  type: 'entry.tags.reject.type',
  format: 'entry.tags.reject.format',
}

export const TAG_REJECT_ACTIONS: Record<string, { label: MessageKey; target: string }> = {
  opinion: { label: 'entry.tags.action.opinion', target: 'reviews' },
  comment: { label: 'entry.reviews.write', target: 'reviews' },
  personal: { label: 'entry.tags.action.personal', target: 'top' },
  cast: { label: 'entry.tags.action.cast', target: 'cast' },
}

export const tagKey = (text: string) => text.normalize('NFKC').toLowerCase().replace(/\s+/g, '')
