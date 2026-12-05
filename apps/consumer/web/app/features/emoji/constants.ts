import type { MessageKey } from '~~/i18n/keys'

export const EMOJI_SET_NAME_REGEX = /^[\p{L}\p{N}_-]{2,16}$/u
export const EMOJI_NAME_REGEX = /^[\p{L}\p{N}_-]{1,32}$/u
export const EMOJI_MAX_FILE_BYTES = 512 * 1024
export const EMOJI_VISIBILITY_OPTIONS: { label: MessageKey; value: 'PRIVATE' | 'PUBLIC' }[] = [
  { label: 'emoji.visibility.PRIVATE', value: 'PRIVATE' },
  { label: 'emoji.visibility.PUBLIC', value: 'PUBLIC' },
]
