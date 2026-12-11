import {
  isPromoSlotKey,
  PROMO_FORMATS,
  PROMO_SLOTS,
  PROMO_SLOT_KEYS,
  promoGaps,
  type PromoCreativeShape,
} from '../src/promotion'

const creative = (patch: Partial<PromoCreativeShape> = {}): PromoCreativeShape => ({
  assets: [],
  title: null,
  link: null,
  galgame_id: null,
  ...patch,
})

describe('promotion slots', () => {
  it('gives every slot a known format, at least one platform and room for one creative', () => {
    for (const key of PROMO_SLOT_KEYS) {
      const slot = PROMO_SLOTS[key]
      expect(PROMO_FORMATS[slot.format]).toBeDefined()
      expect(slot.platforms.length).toBeGreaterThan(0)
      expect(slot.max).toBeGreaterThan(0)
    }
  })

  it('places the stage creatives on frames inside its capacity', () => {
    const stage = PROMO_SLOTS.GALGAME_LANDING_STAGE
    expect(stage.frames).toEqual([1, 3])
    expect(stage.frames.length).toBe(stage.max)
  })

  it('recognizes only registered slot keys', () => {
    expect(isPromoSlotKey('GALGAME_LANDING_STAGE')).toBe(true)
    expect(isPromoSlotKey('toString')).toBe(false)
    expect(isPromoSlotKey('UNKNOWN')).toBe(false)
  })
})

describe('promoGaps', () => {
  it('asks a banner for its image and a link, never for a title', () => {
    expect(promoGaps('BANNER', creative())).toEqual(['asset:BANNER', 'link'])
    expect(promoGaps('BANNER', creative({ assets: ['BANNER'], link: 'https://a.test' }))).toEqual(
      [],
    )
  })

  it('asks a rail card for the wide image, a title and a link', () => {
    expect(promoGaps('RAIL', creative({ assets: ['WIDE'] }))).toEqual(['title', 'link'])
  })

  it('lets a nav item go without any image', () => {
    expect(promoGaps('NAV', creative({ title: 'A', link: '/a' }))).toEqual([])
    expect(promoGaps('NAV', creative({ assets: ['CAPSULE'] }))).toEqual(['title', 'link'])
  })

  it('takes a stage frame that names a galgame as complete', () => {
    expect(promoGaps('STAGE', creative({ galgame_id: 7 }))).toEqual([])
  })

  it('asks a custom stage frame for the wide image, and a title or a logo', () => {
    expect(promoGaps('STAGE', creative())).toEqual(['asset:WIDE', 'title'])
    expect(promoGaps('STAGE', creative({ assets: ['LOGO'] }))).toEqual(['asset:WIDE'])
    expect(promoGaps('STAGE', creative({ assets: ['WIDE'] }))).toEqual(['title'])
    expect(promoGaps('STAGE', creative({ assets: ['WIDE'], title: 'A' }))).toEqual([])
    expect(promoGaps('STAGE', creative({ assets: ['WIDE', 'LOGO'] }))).toEqual([])
  })
})
