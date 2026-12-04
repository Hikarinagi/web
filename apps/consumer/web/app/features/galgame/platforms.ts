import { PLATFORM_CODES, type PlatformCode } from '@hikarinagi/shared'
import { codeText } from '~/utils/i18n'
import { sortByOrder } from '~/utils/order'

export interface PlatformGroup {
  key: string
  label: string
  codes: PlatformCode[]
}

export const PLATFORM_GROUPS: PlatformGroup[] = [
  { key: 'pc', label: 'PC', codes: ['win', 'mac', 'lin', 'p98'] },
  {
    key: 'console',
    label: '家用机',
    codes: ['swi', 'sw2', 'ps5', 'ps4', 'ps3', 'ps2', 'ps1', 'xbo', 'xxs', 'wii', 'sfc', 'pce'],
  },
  { key: 'handheld', label: '掌机', codes: ['psv', 'psp', 'n3d', 'nds', 'gba'] },
  { key: 'mobile', label: '移动', codes: ['ios', 'and'] },
  { key: 'web', label: '网页', codes: ['web'] },
  { key: 'other', label: '其他', codes: ['dvd', 'bdp', 'oth'] },
]

export function platformLabel(code: string): string {
  return codeText('platform', code) ?? code
}

export function sortPlatforms(codes: string[]): string[] {
  return sortByOrder(codes, PLATFORM_CODES)
}
