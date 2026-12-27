import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { VISITOR_COOKIE } from '../../../shared/utils/visitor'

const KEY = 'hikari:visitor'
const EARLIER = '0f8fad5b-d9cb-469f-a165-70867728950e'

type Hook = (to: unknown, from: { matched: unknown[] }, failure?: unknown) => void

let navigated: Hook
const fetched = vi.fn(
  (_url: string, _options: { query: { slots: string[]; visitor?: string } }) => ({
    data: ref(null),
  }),
)

async function openPage() {
  vi.resetModules()
  const session = await import('../../../app/features/recommend/session')
  const { useHeaderPromoNav } = await import('../../../app/features/promotion/useHeaderPromoNav')
  const { default: plugin } = await import('../../../app/plugins/visitor.client')
  ;(plugin as unknown as { setup: () => void }).setup()
  navigated({}, { matched: [] })
  return { ...session, useHeaderPromoNav }
}

function askedAs() {
  return fetched.mock.calls.at(-1)?.[1].query
}

beforeEach(() => {
  localStorage.clear()
  document.cookie = `${VISITOR_COOKIE}=; path=/; max-age=0`
  fetched.mockClear()
  vi.stubGlobal('defineNuxtPlugin', (plugin: unknown) => plugin)
  vi.stubGlobal('onNuxtReady', (run: () => void) => run())
  vi.stubGlobal('useRouter', () => ({
    afterEach: (hook: Hook) => {
      navigated = hook
    },
  }))
  vi.stubGlobal('usePromoPreview', () => ref(null))
  vi.stubGlobal('useHikariApiData', fetched)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('visitor id', () => {
  it('is not known on the page that made it, though that page can already use it', async () => {
    const page = await openPage()

    expect(page.knownVisitor()).toBeUndefined()
    expect(page.visitorId()).toMatch(/^[0-9a-f-]{36}$/)
    expect(page.visitorId()).toBe(localStorage.getItem(KEY))
    expect(document.cookie).toContain(`${VISITOR_COOKIE}=${page.visitorId()}`)
    expect(page.knownVisitor()).toBeUndefined()
  })

  it('is known once the visitor goes on to another page', async () => {
    const page = await openPage()

    navigated({}, { matched: [{}] }, new Error('aborted'))
    expect(page.knownVisitor()).toBeUndefined()

    navigated({}, { matched: [{}] })
    expect(page.knownVisitor()).toBe(localStorage.getItem(KEY))
  })

  it('is known at once when an earlier visit left it', async () => {
    localStorage.setItem(KEY, EARLIER)
    const page = await openPage()

    expect(page.knownVisitor()).toBe(EARLIER)
  })

  it('stays unknown when the browser keeps nothing', async () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
    })
    const page = await openPage()

    navigated({}, { matched: [{}] })
    expect(page.visitorId()).toBeUndefined()
    expect(page.knownVisitor()).toBeUndefined()
  })
})

describe('useHeaderPromoNav', () => {
  it('asks for the header ads of a first visit without a visitor id', async () => {
    const page = await openPage()
    page.useHeaderPromoNav()

    expect(askedAs()).toEqual({ slots: ['NAV'] })
  })

  it('asks for the header ads of a returning visitor with the id', async () => {
    localStorage.setItem(KEY, EARLIER)
    const page = await openPage()
    page.useHeaderPromoNav()

    expect(askedAs()).toEqual({ slots: ['NAV'], visitor: EARLIER })
  })
})
