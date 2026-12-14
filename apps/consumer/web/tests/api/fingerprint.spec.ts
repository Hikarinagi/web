import { createHash } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { envFingerprint } from '@hikarinagi/shared'

const CHROME =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36'
const SAFARI =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1'
const RENDERER = 'ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)'

interface Browser {
  navigator?: Record<string, unknown>
  screen?: Record<string, unknown>
  chromium?: boolean
  canvas?: string | null
  masked?: string
  webgl?: boolean
}

describe('browser environment fingerprint', () => {
  const loseContext = vi.fn()
  const extensions: string[] = []

  function use(browser: Browser = {}) {
    const { chromium = true, canvas = 'data:image/png;base64,AAAA', webgl = true } = browser
    vi.stubGlobal('navigator', {
      userAgent: CHROME,
      platform: 'MacIntel',
      languages: ['zh-CN', 'en'],
      hardwareConcurrency: 10,
      deviceMemory: 8,
      maxTouchPoints: 0,
      ...browser.navigator,
    })
    vi.stubGlobal('screen', { width: 1728, height: 1117, colorDepth: 30, ...browser.screen })
    vi.stubGlobal('devicePixelRatio', 2)
    if (chromium) vi.stubGlobal('chrome', {})
    const gl = {
      VENDOR: 0x1f00,
      RENDERER: 0x1f01,
      getParameter: (name: number) =>
        ({
          0x1f00: 'WebKit',
          0x1f01: browser.masked ?? 'WebKit WebGL',
          0x9245: 'Google Inc. (Apple)',
          0x9246: RENDERER,
        })[name],
      getExtension: (name: string) => {
        extensions.push(name)
        if (name === 'WEBGL_debug_renderer_info')
          return { UNMASKED_VENDOR_WEBGL: 0x9245, UNMASKED_RENDERER_WEBGL: 0x9246 }
        if (name === 'WEBGL_lose_context') return { loseContext }
        return null
      },
    }
    const context = new Proxy({}, { get: () => () => undefined, set: () => true })
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(((kind: string) =>
      kind === '2d' ? (canvas === null ? null : context) : webgl ? gl : null) as never)
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation(() => canvas ?? '')
  }

  function expected(parts: unknown[]) {
    return createHash('sha256')
      .update(JSON.stringify(parts))
      .digest()
      .subarray(0, 16)
      .toString('base64url')
  }

  beforeEach(() => {
    loseContext.mockClear()
    extensions.length = 0
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('reduces the environment to the first 128 bits of a SHA-256 in base64url', async () => {
    use()

    const value = await envFingerprint()

    expect(value).toMatch(/^[A-Za-z0-9_-]{22}$/)
    expect(value).toBe(
      expected([
        CHROME,
        'MacIntel',
        ['zh-CN', 'en'],
        Intl.DateTimeFormat().resolvedOptions().timeZone,
        [1728, 1117],
        30,
        2,
        10,
        8,
        0,
        'data:image/png;base64,AAAA',
        ['Google Inc. (Apple)', RENDERER],
      ]),
    )
  })

  it('gives the same value for the same environment, whatever the screen orientation', async () => {
    use()
    const first = await envFingerprint()
    const second = await envFingerprint()
    vi.unstubAllGlobals()
    use({ screen: { width: 1117, height: 1728 } })

    expect(second).toBe(first)
    expect(await envFingerprint()).toBe(first)
  })

  it.each<[string, Browser]>([
    ['the user agent', { navigator: { userAgent: CHROME.replace('143', '144') } }],
    ['the screen size', { screen: { width: 1920, height: 1080 } }],
    ['the languages', { navigator: { languages: ['en'] } }],
    ['the canvas rendering', { canvas: 'data:image/png;base64,BBBB' }],
    ['the graphics renderer', { webgl: false }],
  ])('changes with %s', async (_, browser) => {
    use()
    const base = await envFingerprint()
    vi.unstubAllGlobals()
    use(browser)

    expect(await envFingerprint()).not.toBe(base)
  })

  it.each<[string, Browser]>([
    ['a browser without a Chromium engine', { chromium: false, navigator: { userAgent: SAFARI } }],
    ['Brave', { navigator: { brave: {} } }],
  ])(
    'leaves out canvas and core count in %s, which randomize them per session',
    async (_, browser) => {
      use(browser)
      const base = await envFingerprint()
      vi.restoreAllMocks()
      vi.unstubAllGlobals()
      use({
        ...browser,
        navigator: { ...browser.navigator, hardwareConcurrency: 4 },
        canvas: 'data:image/png;base64,BBBB',
      })

      expect(await envFingerprint()).toBe(base)
    },
  )

  it('reads the unmasked graphics renderer only where the plain one is masked, and releases the context', async () => {
    use()
    await envFingerprint()
    expect(extensions).toEqual(['WEBGL_debug_renderer_info', 'WEBGL_lose_context'])
    expect(loseContext).toHaveBeenCalledTimes(1)

    vi.unstubAllGlobals()
    extensions.length = 0
    use({ chromium: false, masked: 'Apple M2, or similar' })
    await envFingerprint()
    expect(extensions).toEqual(['WEBGL_lose_context'])
    expect(loseContext).toHaveBeenCalledTimes(2)
  })

  it('still yields a value without canvas or WebGL', async () => {
    use({ canvas: null, webgl: false })

    expect(await envFingerprint()).toMatch(/^[A-Za-z0-9_-]{22}$/)
  })
})
