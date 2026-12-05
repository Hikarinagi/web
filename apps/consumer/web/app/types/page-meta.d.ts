import type { PermissionCheck } from '@hikarinagi/shared'
import type { MessageKey } from '~~/i18n/keys'

declare module '#app' {
  interface PageMeta {
    requiredPermission?: PermissionCheck
    title?: MessageKey
  }
}

export {}
