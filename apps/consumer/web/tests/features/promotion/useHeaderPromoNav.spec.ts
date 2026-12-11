import { afterEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { useHeaderPromoNav } from '../../../app/features/promotion/useHeaderPromoNav'

function previewed(query: Record<string, string>, token: string | null) {
  vi.stubGlobal('useRoute', () => ({ query }))
  vi.stubGlobal('usePromoPreview', () => ref(token))
  vi.stubGlobal('useHikariApiData', () => ({ data: ref(undefined) }))
  return useHeaderPromoNav().previewed.value
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('useHeaderPromoNav', () => {
  it('previews the nav only when a preview asks for the nav slot', () => {
    expect(previewed({ promo_slot: 'NAV' }, 'a'.repeat(22))).toBe(true)
    expect(previewed({ promo_slot: 'GALGAME_DOWNLOADS' }, 'a'.repeat(22))).toBe(false)
    expect(previewed({}, 'a'.repeat(22))).toBe(false)
    expect(previewed({ promo_slot: 'NAV' }, null)).toBe(false)
  })
})
