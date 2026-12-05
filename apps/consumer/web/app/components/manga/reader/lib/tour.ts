import type { TourAlign, TourSide } from '@hina-ui/vue'
import type { MangaReaderDirection, MangaReaderMode } from './settings'

export const MANGA_READER_TOUR_KEY = 'hikari-manga-reader-tour'

export type MangaTourTarget =
  | 'next'
  | 'previous'
  | 'center'
  | 'page'
  | 'pager'
  | 'pageNumber'
  | 'jump'
  | 'settings'
  | 'panel'
  | 'guide'

export type MangaTourScript = 'tap' | 'swipe' | 'scroll' | 'zoom' | 'toolbar' | 'pager' | 'settings'

export interface MangaTourStep {
  key: MangaTourScript
  title: string
  description: string
  target: MangaTourTarget
  side: TourSide
  align?: TourAlign
  padding?: number
  chrome: boolean
}

export interface MangaTourContext {
  coarsePointer: boolean
  zoomable: boolean
  mode: MangaReaderMode
  direction: MangaReaderDirection
  tapSides: boolean
  narrow: boolean
}

export function mangaTourSteps(context: MangaTourContext): MangaTourStep[] {
  const { coarsePointer, zoomable, mode, direction, tapSides, narrow } = context
  const paged = mode === 'paged'
  const sides = paged && tapSides
  const rtl = direction === 'rtl'
  const device = coarsePointer ? 'touch' : 'mouse'
  const beside: TourSide = narrow ? 'bottom' : rtl ? 'right' : 'left'
  const steps: MangaTourStep[] = []

  if (!paged) {
    steps.push({
      key: 'scroll',
      title: translate('common.read'),
      description: translate(`manga.reader.tour.scroll.${device}`),
      target: 'page',
      side: narrow ? 'bottom' : 'right',
      padding: 0,
      chrome: false,
    })
  } else if (sides) {
    steps.push({
      key: 'tap',
      title: translate('common.reader.paged'),
      description: translate(`manga.reader.tour.tap.${direction}.${device}`),
      target: 'next',
      side: beside,
      align: narrow ? (rtl ? 'start' : 'end') : 'center',
      padding: 0,
      chrome: false,
    })
  } else {
    steps.push({
      key: 'swipe',
      title: translate('common.reader.paged'),
      description: coarsePointer
        ? translate(`manga.reader.tour.swipe.${direction}`)
        : translate('manga.reader.tour.drag'),
      target: 'page',
      side: beside,
      padding: 0,
      chrome: false,
    })
  }

  if (paged && zoomable) {
    steps.push({
      key: 'zoom',
      title: translate('manga.reader.tour.zoom'),
      description: translate(`manga.reader.tour.zoomHint.${device}`),
      target: 'page',
      side: beside,
      padding: 0,
      chrome: false,
    })
  }

  steps.push(
    {
      key: 'toolbar',
      title: translate('common.reader.toolbar'),
      description: sides
        ? translate('manga.reader.tour.toolbarHint.sides')
        : translate('manga.reader.tour.toolbarHint.page'),
      target: sides ? 'center' : 'page',
      side: narrow ? 'bottom' : 'right',
      padding: 0,
      chrome: false,
    },
    {
      key: 'pager',
      title: translate('manga.reader.tour.pager'),
      description: translate('manga.reader.tour.pagerHint'),
      target: 'pager',
      side: 'top',
      chrome: true,
    },
    {
      key: 'settings',
      title: translate('common.reader.settings'),
      description: paged
        ? translate('manga.reader.tour.settingsHint.paged')
        : translate('manga.reader.tour.settingsHint.scroll'),
      target: 'settings',
      side: narrow ? 'top' : 'bottom',
      align: 'end',
      chrome: true,
    },
  )

  return steps
}
