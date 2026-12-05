import type { MessageKey } from '~~/i18n/keys'
import { READER_SYSTEM_THEME, READER_THEMES } from './themes'

export type ReaderFontId = 'original' | 'song' | 'kai'
export type ReaderFlow = 'paged' | 'scrolled'
export type ReaderSpread = 'auto' | 'single' | 'double'
export type ReaderEffect = 'paper' | 'cover' | 'slide' | 'fade' | 'none'

export interface ReaderDeviceSettings {
  fontSize: number
  lineHeight: number
  margin: number
  pageWidth: number
  flow: ReaderFlow
  spread: ReaderSpread
  effect: ReaderEffect
  tapTurn: boolean
  showTime: boolean
  showGuide: boolean
  keepAwake: boolean
}

export const READER_FONT_IDS: readonly ReaderFontId[] = ['original', 'song', 'kai']

export const READER_RANGES = {
  fontSize: { min: 12, max: 36, step: 1 },
  lineHeight: { min: 1.2, max: 2.4, step: 0.1 },
  margin: { min: 0, max: 120, step: 4 },
  pageWidth: { min: 480, step: 20 },
} as const

export function widestPage(windowWidth: number) {
  const { min, step } = READER_RANGES.pageWidth
  return min + Math.ceil(Math.max(0, windowWidth - min) / step) * step
}

export const READER_FLOWS: readonly { value: ReaderFlow; label: MessageKey }[] = [
  { value: 'paged', label: 'common.reader.paged' },
  { value: 'scrolled', label: 'lightNovelReader.settings.flows.scrolled' },
]

export const READER_SPREADS: readonly { value: ReaderSpread; label: MessageKey }[] = [
  { value: 'auto', label: 'common.auto' },
  { value: 'single', label: 'common.reader.single' },
  { value: 'double', label: 'common.reader.double' },
]

export const READER_EFFECTS: readonly { value: ReaderEffect; label: MessageKey }[] = [
  { value: 'paper', label: 'lightNovelReader.settings.effects.paper' },
  { value: 'cover', label: 'lightNovelReader.settings.effects.cover' },
  { value: 'slide', label: 'lightNovelReader.settings.effects.slide' },
  { value: 'fade', label: 'lightNovelReader.settings.effects.fade' },
  { value: 'none', label: 'common.none' },
]

export function deviceDefaults(phone: boolean): ReaderDeviceSettings {
  return {
    fontSize: phone ? 17 : 18,
    lineHeight: 1.9,
    margin: phone ? 24 : 60,
    pageWidth: 900,
    flow: 'paged',
    spread: 'auto',
    effect: 'paper',
    tapTurn: false,
    showTime: false,
    showGuide: true,
    keepAwake: true,
  }
}

export function accountTheme(index: number | undefined) {
  if (index === READER_SYSTEM_THEME) return index
  return READER_THEMES.some(theme => theme.index === index) ? index! : READER_SYSTEM_THEME
}

export function accountFont(value: string | undefined): ReaderFontId {
  return READER_FONT_IDS.find(id => id === value) ?? 'original'
}
