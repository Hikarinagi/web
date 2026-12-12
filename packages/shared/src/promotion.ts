export type PromoAssetKind =
  'WIDE' | 'STAGE_MOBILE' | 'BANNER' | 'BANNER_MOBILE' | 'COVER' | 'CAPSULE' | 'LOGO'

export type PromoPlatform = 'WEB_DESKTOP' | 'WEB_MOBILE' | 'APP'

export type PromoFormat = 'STAGE' | 'BANNER' | 'RAIL' | 'NAV'

export const PROMO_ASSET_SIZES: Record<PromoAssetKind, { width: number; height: number } | null> = {
  WIDE: { width: 1920, height: 1080 },
  STAGE_MOBILE: { width: 1080, height: 1350 },
  BANNER: { width: 1920, height: 320 },
  BANNER_MOBILE: { width: 1080, height: 360 },
  COVER: { width: 900, height: 1200 },
  CAPSULE: { width: 500, height: 193 },
  LOGO: null,
}

export type PromoText = 'title' | 'description' | 'action_label'

export interface PromoFormatSpec {
  assets: readonly PromoAssetKind[]
  optional: readonly PromoAssetKind[]
  labeled: boolean
  lines: Partial<Record<PromoText, number>>
}

export const PROMO_FORMATS: Record<PromoFormat, PromoFormatSpec> = {
  STAGE: {
    assets: ['WIDE'],
    optional: ['LOGO'],
    labeled: true,
    lines: { title: 2, description: 2, action_label: 1 },
  },
  BANNER: { assets: ['BANNER'], optional: [], labeled: true, lines: {} },
  RAIL: { assets: ['WIDE'], optional: [], labeled: true, lines: { title: 1, description: 1 } },
  NAV: { assets: [], optional: ['CAPSULE', 'LOGO'], labeled: false, lines: { title: 1 } },
}

export type PromoWork = 'GALGAME' | 'LIGHT_NOVEL' | 'MANGA'

export interface PromoSlot {
  format: PromoFormat
  platforms: readonly PromoPlatform[]
  max: number
  every?: number
  frames?: readonly number[]
  page: string
  work?: PromoWork
}

const WEB: readonly PromoPlatform[] = ['WEB_DESKTOP', 'WEB_MOBILE']
const DESKTOP: readonly PromoPlatform[] = ['WEB_DESKTOP']

export const PROMO_SLOTS = {
  NAV: { format: 'NAV', platforms: WEB, max: 2, page: '/' },
  FEED_CAROUSEL: { format: 'RAIL', platforms: DESKTOP, max: 1, frames: [1], page: '/' },
  GALGAME_LANDING_STAGE: {
    format: 'STAGE',
    platforms: WEB,
    max: 2,
    frames: [1, 3],
    page: '/galgames',
  },
  GALGAME_LANDING_FEED: {
    format: 'BANNER',
    platforms: WEB,
    max: 4,
    every: 2,
    page: '/galgames',
  },
  LIGHT_NOVEL_LANDING_FEED: {
    format: 'BANNER',
    platforms: WEB,
    max: 4,
    every: 2,
    page: '/light-novels',
  },
  MANGA_LANDING_FEED: { format: 'BANNER', platforms: WEB, max: 4, every: 2, page: '/mangas' },
  GALGAME_DOWNLOADS: {
    format: 'BANNER',
    platforms: WEB,
    max: 3,
    page: '/galgames/{id}/downloads',
    work: 'GALGAME',
  },
  GALGAME_DETAIL_RAIL: {
    format: 'RAIL',
    platforms: DESKTOP,
    max: 1,
    page: '/galgames/{id}',
    work: 'GALGAME',
  },
  GALGAME_DETAIL_FEED: {
    format: 'BANNER',
    platforms: WEB,
    max: 4,
    every: 2,
    page: '/galgames/{id}',
    work: 'GALGAME',
  },
  MANGA_DETAIL_FEED: {
    format: 'BANNER',
    platforms: WEB,
    max: 4,
    every: 2,
    page: '/mangas/{id}',
    work: 'MANGA',
  },
  LIGHT_NOVEL_DETAIL_FEED: {
    format: 'BANNER',
    platforms: WEB,
    max: 4,
    every: 2,
    page: '/light-novels/{id}',
    work: 'LIGHT_NOVEL',
  },
} as const satisfies Record<string, PromoSlot>

export type PromoSlotKey = keyof typeof PROMO_SLOTS

export const PROMO_SLOT_KEYS = Object.keys(PROMO_SLOTS) as PromoSlotKey[]

export function isPromoSlotKey(value: string): value is PromoSlotKey {
  return Object.hasOwn(PROMO_SLOTS, value)
}

export interface PromoCreativeShape {
  assets: readonly PromoAssetKind[]
  title: string | null
  link: string | null
  galgame_id: number | null
}

export type PromoGap = `asset:${PromoAssetKind}` | 'title' | 'link'

export function promoGaps(format: PromoFormat, creative: PromoCreativeShape): PromoGap[] {
  const has = (kind: PromoAssetKind) => creative.assets.includes(kind)
  const gaps: PromoGap[] = []
  if (format === 'STAGE') {
    if (creative.galgame_id !== null) return gaps
    if (!has('WIDE')) gaps.push('asset:WIDE')
    if (!creative.title && !has('LOGO')) gaps.push('title')
    return gaps
  }
  for (const kind of PROMO_FORMATS[format].assets) if (!has(kind)) gaps.push(`asset:${kind}`)
  if (format !== 'BANNER' && !creative.title) gaps.push('title')
  if (!creative.link) gaps.push('link')
  return gaps
}
