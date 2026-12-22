import v3 from './zh-CN/v3'
import v4 from './zh-CN/v4'

export interface ReferenceMessages {
  codes: Record<string, Record<string, string>>
  text: Record<string, string>
}

export const REFERENCE_MESSAGES = {
  'zh-CN': { v3, v4 },
} satisfies Record<string, { v3: ReferenceMessages; v4: ReferenceMessages }>

export type ReferenceLocale = keyof typeof REFERENCE_MESSAGES
