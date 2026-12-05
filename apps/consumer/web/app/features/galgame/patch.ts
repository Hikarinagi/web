import { fileSizeLabel } from '~/features/galgame/download'
import { sortByOrder } from '~/utils/order'
import type { MessageKey } from '~~/i18n/keys'

const TYPE_LABELS: Record<string, MessageKey> = {
  manual: 'galgame.downloads.patch.types.manual',
  ai: 'galgame.downloads.patch.types.ai',
  machine_polishing: 'galgame.downloads.patch.types.machinePolishing',
  machine: 'galgame.downloads.patch.types.machine',
  save: 'galgame.downloads.patch.types.save',
  crack: 'galgame.downloads.patch.types.crack',
  fix: 'galgame.downloads.patch.types.fix',
  mod: 'galgame.downloads.patch.types.mod',
  r18: 'galgame.downloads.patch.types.r18',
  decensor: 'galgame.downloads.patch.types.decensor',
  image: 'galgame.downloads.patch.types.image',
  other: 'galgame.downloads.patch.types.other',
}

const LANGUAGE_LABELS: Record<string, MessageKey> = {
  'zh-Hans': 'galgame.downloads.language.hans',
  'zh-Hant': 'galgame.downloads.language.hant',
  ja: 'galgame.downloads.language.ja',
  en: 'galgame.downloads.language.en',
  other: 'galgame.downloads.language.other',
}

const PLATFORM_LABELS: Record<string, MessageKey> = {
  windows: 'galgame.downloads.platform.windows',
  macos: 'galgame.downloads.platform.macos',
  linux: 'galgame.downloads.platform.linux',
  android: 'galgame.downloads.platform.android',
  ios: 'galgame.downloads.platform.ios',
  other: 'galgame.downloads.platform.other',
}

export function patchTypeLabel(code: string): string {
  const key = TYPE_LABELS[code]
  return key ? translate(key) : code
}

function labelOptions(codes: string[], labels: Record<string, MessageKey>) {
  return sortByOrder([...new Set(codes)], Object.keys(labels)).map(code => {
    const key = labels[code]
    return { value: code, label: key ? translate(key) : code }
  })
}

export function patchTypeOptions(codes: string[]) {
  return labelOptions(codes, TYPE_LABELS)
}

export function patchLanguageOptions(codes: string[]) {
  return labelOptions(codes, LANGUAGE_LABELS)
}

export function patchPlatformOptions(codes: string[]) {
  return labelOptions(codes, PLATFORM_LABELS)
}

export function patchLanguages(codes: string[]): string {
  return patchLanguageOptions(codes)
    .map(option => option.label)
    .join(translate('common.listSeparator'))
}

export function patchPlatforms(codes: string[]): string {
  return patchPlatformOptions(codes)
    .map(option => option.label)
    .join(translate('common.listSeparator'))
}

export function patchSizeBytes(size: string): number | null {
  const match = /^([\d.]+)\s*([KMGT]?)B$/i.exec(size.trim())
  if (!match) return null

  const power = ['', 'K', 'M', 'G', 'T'].indexOf(match[2]!.toUpperCase())
  return Number(match[1]) * 1024 ** power
}

export function patchSizeLabel(size: string): string {
  const bytes = patchSizeBytes(size)
  return bytes === null ? size : fileSizeLabel(bytes)
}
