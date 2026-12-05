import { PLATFORM_CODES, type PlatformCode } from '@hikarinagi/shared'
import { codeText } from '~/utils/i18n'
import { sortByOrder } from '~/utils/order'
import type { MessageKey } from '~~/i18n/keys'

export interface PlatformGroup {
  key: string
  label: MessageKey
  codes: PlatformCode[]
}

export const PLATFORM_GROUPS: PlatformGroup[] = [
  { key: 'pc', label: 'galgame.platformGroup.pc', codes: ['win', 'mac', 'lin', 'p98'] },
  {
    key: 'console',
    label: 'galgame.platformGroup.console',
    codes: ['swi', 'sw2', 'ps5', 'ps4', 'ps3', 'ps2', 'ps1', 'xbo', 'xxs', 'wii', 'sfc', 'pce'],
  },
  {
    key: 'handheld',
    label: 'galgame.platformGroup.handheld',
    codes: ['psv', 'psp', 'n3d', 'nds', 'gba'],
  },
  { key: 'mobile', label: 'galgame.platformGroup.mobile', codes: ['ios', 'and'] },
  { key: 'web', label: 'galgame.platformGroup.web', codes: ['web'] },
  { key: 'other', label: 'galgame.platformGroup.other', codes: ['dvd', 'bdp', 'oth'] },
]

export function platformLabel(code: string): string {
  return codeText('platform', code) ?? code
}

export function sortPlatforms(codes: string[]): string[] {
  return sortByOrder(codes, PLATFORM_CODES)
}
