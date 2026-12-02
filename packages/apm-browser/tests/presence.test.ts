import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApm, nanos } from '../src/index.js'
import { DEVICE_STORAGE_KEY } from '../src/device.js'
import { Exporter } from '../src/exporter.js'
import { PRESENCE_IDLE_MS, PRESENCE_INTERVAL_MS } from '../src/presence.js'

type Sent = { url: string; body: any; init: RequestInit }

const START = 1_758_000_000_000

let visibility: DocumentVisibilityState = 'visible'
let webdriver = false
const installed: Array<() => void> = []

function watch(apm: ReturnType<typeof createApm>) {
  const stop = apm.installPresence()
  installed.push(stop)
  return stop
}

function setVisibility(next: DocumentVisibilityState) {
  visibility = next
  document.dispatchEvent(new Event('visibilitychange', { bubbles: true }))
}

function interact(type: string) {
  document.body.dispatchEvent(new Event(type))
}

function memoryStorage() {
  const map = new Map<string, string>()
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
    removeItem: (key: string) => void map.delete(key),
    map,
  }
}

function build(overrides: Partial<Parameters<typeof createApm>[0]> = {}, status = 200) {
  const sent: Sent[] = []
  const storage = memoryStorage()
  const impl = vi.fn(async (url: string, init: RequestInit) => {
    sent.push({ url, body: JSON.parse(String(init.body)), init })
    return new Response(null, { status })
  })
  const apm = createApm({
    endpoint: 'https://www.example.test/nagi',
    key: 'hkapm_test',
    service: 'hikari-web',
    version: '1.2.3',
    environment: 'staging',
    fetch: impl as unknown as typeof fetch,
    now: () => Date.now(),
    random: () => 0.5,
    storage,
    ...overrides,
  })
  return { apm, sent, impl, storage }
}

const logsOf = (sent: Sent[]) =>
  sent
    .filter(s => s.url.endsWith('/v1/logs'))
    .flatMap(s => s.body.resourceLogs[0].scopeLogs[0].logRecords)
const attr = (record: any, key: string) =>
  record.attributes.find((kv: any) => kv.key === key)?.value
const beatsOf = (sent: Sent[]) => logsOf(sent).filter(record => record.eventName === 'presence')
const statesOf = (sent: Sent[]) =>
  beatsOf(sent).map(record => attr(record, 'hikari.presence').stringValue)

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(START)
  visibility = 'visible'
  webdriver = false
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    get: () => visibility,
  })
  Object.defineProperty(navigator, 'webdriver', { configurable: true, get: () => webdriver })
})

afterEach(() => {
  for (const stop of installed.splice(0)) stop()
  Reflect.deleteProperty(document, 'visibilityState')
  Reflect.deleteProperty(navigator, 'webdriver')
  vi.useRealTimers()
})

describe('presence heartbeats', () => {
  it('beats at once when visible, every 30 seconds, away on hide, and again on show', async () => {
    const { apm, sent } = build()
    watch(apm)
    expect(statesOf(sent)).toEqual(['active'])

    await vi.advanceTimersByTimeAsync(PRESENCE_INTERVAL_MS - 1)
    expect(statesOf(sent)).toEqual(['active'])
    await vi.advanceTimersByTimeAsync(1)
    expect(statesOf(sent)).toEqual(['active', 'active'])
    await vi.advanceTimersByTimeAsync(PRESENCE_INTERVAL_MS)
    expect(statesOf(sent)).toEqual(['active', 'active', 'active'])

    setVisibility('hidden')
    expect(statesOf(sent)).toEqual(['active', 'active', 'active', 'away'])
    await vi.advanceTimersByTimeAsync(PRESENCE_INTERVAL_MS * 4)
    expect(statesOf(sent)).toHaveLength(4)

    setVisibility('visible')
    expect(statesOf(sent)).toEqual(['active', 'active', 'active', 'away', 'active'])
    await vi.advanceTimersByTimeAsync(PRESENCE_INTERVAL_MS)
    expect(statesOf(sent)).toEqual(['active', 'active', 'active', 'away', 'active', 'active'])
    expect(sent).toHaveLength(6)
    expect(sent.every(s => beatsOf([s]).length === 1)).toBe(true)
  })

  it('stays silent for a page that loads hidden until it becomes visible', async () => {
    visibility = 'hidden'
    const { apm, sent } = build()
    watch(apm)
    await vi.advanceTimersByTimeAsync(PRESENCE_INTERVAL_MS * 2)
    expect(sent).toHaveLength(0)
    setVisibility('visible')
    expect(statesOf(sent)).toEqual(['active'])
  })

  it('sends away once across visibilitychange and pagehide, and resumes on pageshow', () => {
    const { apm, sent } = build()
    watch(apm)
    setVisibility('hidden')
    window.dispatchEvent(new Event('pagehide'))
    expect(statesOf(sent)).toEqual(['active', 'away'])

    visibility = 'visible'
    window.dispatchEvent(new Event('pageshow'))
    expect(statesOf(sent)).toEqual(['active', 'away', 'active'])
    window.dispatchEvent(new Event('pagehide'))
    expect(statesOf(sent)).toEqual(['active', 'away', 'active', 'away'])
  })

  it('sends nothing under webdriver', async () => {
    webdriver = true
    const { apm, impl } = build()
    watch(apm)
    await vi.advanceTimersByTimeAsync(PRESENCE_INTERVAL_MS * 2)
    setVisibility('hidden')
    setVisibility('visible')
    expect(impl).not.toHaveBeenCalled()
  })

  it('carries the same identity as other events and leaves the device out of the resource', () => {
    const { apm, sent, storage } = build()
    apm.identify('42')
    apm.pageView({ path: '/galgames/1', route: '/galgames/:id' })
    watch(apm)
    const [beat] = beatsOf(sent)
    expect(beat.severityNumber).toBe(9)
    expect(attr(beat, 'hikari.presence')).toEqual({ stringValue: 'active' })
    expect(attr(beat, 'device.id')).toEqual({ stringValue: storage.map.get(DEVICE_STORAGE_KEY) })
    expect(attr(beat, 'session.id')).toEqual({ stringValue: apm.sessionId })
    expect(attr(beat, 'user.id')).toEqual({ stringValue: '42' })
    expect(attr(beat, 'url.path')).toEqual({ stringValue: '/galgames/1' })
    const resource = sent[0]!.body.resourceLogs[0].resource.attributes
    expect(resource.some((kv: any) => kv.key === 'device.id')).toBe(false)
    expect(sent[0]!.init.keepalive).toBe(true)
    expect(sent[0]!.init.headers).toMatchObject({ Authorization: 'Bearer hkapm_test' })
  })

  it('stamps the observed time when the request leaves and keeps the observation time', () => {
    const sent: Sent[] = []
    let clock = 5_000
    const exporter = new Exporter({
      endpoint: 'https://www.example.test/nagi',
      key: 'k',
      scope: 's',
      resource: { 'service.name': 'hikari-web' },
      fetch: (async (url: string, init: RequestInit) => {
        sent.push({ url, body: JSON.parse(String(init.body)), init })
        return new Response(null, { status: 200 })
      }) as unknown as typeof fetch,
      now: () => clock,
      flushIntervalMs: 5000,
      maxQueue: 10,
      maxBatch: 10,
      maxBatchBytes: 48 * 1024,
    })
    exporter.sendNow({ timeMs: 1_000, severity: 9, eventName: 'presence', attributes: {} })
    clock = 9_000
    exporter.sendNow({ timeMs: 8_500, severity: 9, eventName: 'presence', attributes: {} })
    const [first, second] = logsOf(sent)
    expect(first.timeUnixNano).toBe(nanos(1_000))
    expect(first.observedTimeUnixNano).toBe(nanos(5_000))
    expect(second.timeUnixNano).toBe(nanos(8_500))
    expect(second.observedTimeUnixNano).toBe(nanos(9_000))
    expect(exporter.pending).toBe(0)
  })

  it('only heartbeats carry an observed time', async () => {
    const { apm, sent } = build()
    apm.track('favorite_add')
    watch(apm)
    await apm.flush()
    const [beat] = beatsOf(sent)
    const other = logsOf(sent).find(record => record.eventName === 'favorite_add')
    expect(beat.observedTimeUnixNano).toBe(nanos(START))
    expect(other.observedTimeUnixNano).toBeUndefined()
  })

  it('ignores sampling', () => {
    const { apm, sent } = build({ sampleRate: 0, random: () => 0.99 })
    apm.startSpan('GET /a').end({ status: 'ok' })
    watch(apm)
    expect(statesOf(sent)).toEqual(['active'])
  })

  it('never resends a heartbeat that failed while queued records are retried', async () => {
    const { apm, sent } = build({}, 503)
    apm.track('queued')
    watch(apm)
    await apm.flush()
    await apm.flush()
    await vi.advanceTimersByTimeAsync(PRESENCE_INTERVAL_MS - 1)
    expect(beatsOf(sent)).toHaveLength(1)
    expect(logsOf(sent).filter(record => record.eventName === 'queued')).toHaveLength(3)
    await vi.advanceTimersByTimeAsync(1)
    const beats = beatsOf(sent)
    expect(beats).toHaveLength(2)
    expect(beats[0].timeUnixNano).toBe(nanos(START))
    expect(beats[1].timeUnixNano).toBe(nanos(START + PRESENCE_INTERVAL_MS))
  })

  it('swallows a heartbeat that could not be sent at all', async () => {
    const failing = vi.fn(() => Promise.reject(new TypeError('Failed to fetch')))
    const { apm } = build({ fetch: failing as unknown as typeof fetch })
    watch(apm)
    await apm.flush()
    await vi.advanceTimersByTimeAsync(PRESENCE_INTERVAL_MS - 1)
    expect(failing).toHaveBeenCalledTimes(1)
  })

  it('sends away before the hide flush claims the keepalive budget', () => {
    const { apm, sent } = build()
    installed.push(apm.installGlobalHandlers())
    watch(apm)
    apm.track('queued')
    sent.length = 0
    setVisibility('hidden')
    expect(sent).toHaveLength(2)
    expect(statesOf([sent[0]!])).toEqual(['away'])
    expect(logsOf([sent[1]!]).map(record => record.eventName)).toEqual(['queued'])
  })

  it('stops after uninstall', async () => {
    const { apm, impl } = build()
    const stop = watch(apm)
    stop()
    await vi.advanceTimersByTimeAsync(PRESENCE_INTERVAL_MS * 2)
    setVisibility('hidden')
    setVisibility('visible')
    expect(impl).toHaveBeenCalledTimes(1)
  })
})

describe('presence idle detection', () => {
  const INPUTS = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'scroll', 'touchstart']
  const TICKS_UNTIL_IDLE = PRESENCE_IDLE_MS / PRESENCE_INTERVAL_MS

  async function idleOut() {
    await vi.advanceTimersByTimeAsync(PRESENCE_IDLE_MS + PRESENCE_INTERVAL_MS)
  }

  it('listens for interactions on window in the capture phase without blocking scrolling', () => {
    const spy = vi.spyOn(window, 'addEventListener')
    watch(build().apm)
    for (const type of INPUTS) {
      expect(spy).toHaveBeenCalledWith(type, expect.any(Function), { capture: true, passive: true })
    }
    spy.mockRestore()
  })

  it('keeps beating active while the user keeps interacting', async () => {
    const { apm, sent } = build()
    watch(apm)
    for (let i = 0; i < TICKS_UNTIL_IDLE * 2; i++) {
      await vi.advanceTimersByTimeAsync(PRESENCE_INTERVAL_MS - 1_000)
      interact('pointermove')
      await vi.advanceTimersByTimeAsync(1_000)
    }
    expect(statesOf(sent)).toEqual(Array(TICKS_UNTIL_IDLE * 2 + 1).fill('active'))
  })

  it('sends away on the first tick past five minutes without input and then stays silent', async () => {
    const { apm, sent } = build()
    watch(apm)
    await vi.advanceTimersByTimeAsync(PRESENCE_IDLE_MS)
    expect(statesOf(sent)).toEqual(Array(TICKS_UNTIL_IDLE + 1).fill('active'))
    await vi.advanceTimersByTimeAsync(PRESENCE_INTERVAL_MS)
    expect(statesOf(sent)).toEqual([...Array(TICKS_UNTIL_IDLE + 1).fill('active'), 'away'])
    await vi.advanceTimersByTimeAsync(PRESENCE_IDLE_MS * 2)
    expect(statesOf(sent)).toHaveLength(TICKS_UNTIL_IDLE + 2)
  })

  it('resumes at once on the first interaction after an idle stop and not on the next', async () => {
    const { apm, sent } = build()
    watch(apm)
    await idleOut()
    const stopped = statesOf(sent).length
    expect(statesOf(sent).at(-1)).toBe('away')

    interact('pointermove')
    expect(statesOf(sent).slice(stopped)).toEqual(['active'])
    interact('pointermove')
    interact('keydown')
    expect(statesOf(sent)).toHaveLength(stopped + 1)

    await vi.advanceTimersByTimeAsync(PRESENCE_INTERVAL_MS)
    expect(statesOf(sent).slice(stopped)).toEqual(['active', 'active'])
  })

  it.each(INPUTS)('counts %s as an interaction', async type => {
    const { apm, sent } = build()
    watch(apm)
    await idleOut()
    const stopped = statesOf(sent).length
    interact(type)
    expect(statesOf(sent).slice(stopped)).toEqual(['active'])
  })

  it('ignores interactions while hidden', async () => {
    const { apm, sent } = build()
    watch(apm)
    setVisibility('hidden')
    interact('pointerdown')
    interact('keydown')
    await vi.advanceTimersByTimeAsync(PRESENCE_IDLE_MS * 2)
    expect(statesOf(sent)).toEqual(['active', 'away'])
  })

  it('sends nothing more when an idle page is hidden, and resumes when it is shown', async () => {
    const { apm, sent } = build()
    watch(apm)
    await idleOut()
    const stopped = statesOf(sent).length
    setVisibility('hidden')
    window.dispatchEvent(new Event('pagehide'))
    interact('pointerdown')
    expect(statesOf(sent)).toHaveLength(stopped)
    setVisibility('visible')
    expect(statesOf(sent).slice(stopped)).toEqual(['active'])
  })

  it.each([
    [
      'bfcache restore',
      () => {
        window.dispatchEvent(new Event('pagehide'))
        window.dispatchEvent(new Event('pageshow'))
      },
    ],
    [
      'becoming visible',
      () => {
        setVisibility('hidden')
        setVisibility('visible')
      },
    ],
  ])('restarts the idle clock on %s', async (_, restore) => {
    const { apm, sent } = build()
    watch(apm)
    await vi.advanceTimersByTimeAsync(PRESENCE_IDLE_MS - PRESENCE_INTERVAL_MS)
    restore()
    const restored = statesOf(sent).length
    expect(statesOf(sent).slice(restored - 2)).toEqual(['away', 'active'])

    await vi.advanceTimersByTimeAsync(PRESENCE_IDLE_MS)
    expect(statesOf(sent).slice(restored)).toEqual(Array(TICKS_UNTIL_IDLE).fill('active'))
    await vi.advanceTimersByTimeAsync(PRESENCE_INTERVAL_MS)
    expect(statesOf(sent).at(-1)).toBe('away')
  })
})
