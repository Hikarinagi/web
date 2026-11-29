import type { components } from '@hikarinagi/api-contract/v3'
import { translate } from '~/utils/i18n'

export type SpoilerLevel = components['schemas']['StatementDto']['spoiler']

export const SPOILER_LEVELS: readonly SpoilerLevel[] = ['NONE', 'MINOR', 'MAJOR']

export const spoilerLabel = (level: SpoilerLevel) => translate(`wiki.spoiler.${level}`)
