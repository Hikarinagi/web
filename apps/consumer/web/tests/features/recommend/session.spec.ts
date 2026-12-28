import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { visitorId } from '../../../app/features/recommend/session'
import { useHeaderPromoNav } from '../../../app/features/promotion/useHeaderPromoNav'
import { VISITOR_COOKIE } from '../../../shared/utils/visitor'

const KEY = 'hikari:visitor'
const EARLIER = '0f8fad5b-d9cb-469f-a165-70867728950e'

const fetched = vi.fn(
  (_url: string, _options: { query: { slots: string[]; visitor?: string } }) => ({
    data: ref(null),
  }),
)

function askedAs() {
  return fetched.mock.calls.at(-1)?.[1].query
}

beforeEach(() => {
  localStorage.clear()
  document.cookie = `${VISITOR_COOKIE}=; path=/; max-age=0`
  fetched.mockClear()
  vi.stubGlobal('usePromoPreview', () => ref(null))
  vi.stubGlobal('useHikariApiData', fetched)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('visitor id', () => {
  it('is made on the first page and kept in the storage and the cookie', () => {
    const id = visitorId()

    expect(id).toMatch(/^[0-9a-f-]{36}$/)
    expect(visitorId()).toBe(id)
    expect(localStorage.getItem(KEY)).toBe(id)
    expect(document.cookie).toContain(`${VISITOR_COOKIE}=${id}`)
  })

  it('is the one an earlier visit left', () => {
    localStorage.setItem(KEY, EARLIER)

    expect(visitorId()).toBe(EARLIER)
  })

  it('is missing when the browser keeps nothing', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
    })

    expect(visitorId()).toBeUndefined()
  })
})

describe('useHeaderPromoNav', () => {
  it('asks for the header ads with the visitor id, on a first visit too', () => {
    useHeaderPromoNav()

    expect(askedAs()).toEqual({ slots: ['NAV'], visitor: localStorage.getItem(KEY) })
    expect(localStorage.getItem(KEY)).toMatch(/^[0-9a-f-]{36}$/)
  })

  it('asks for the header ads of a returning visitor with the id left before', () => {
    localStorage.setItem(KEY, EARLIER)
    useHeaderPromoNav()

    expect(askedAs()).toEqual({ slots: ['NAV'], visitor: EARLIER })
  })
})
