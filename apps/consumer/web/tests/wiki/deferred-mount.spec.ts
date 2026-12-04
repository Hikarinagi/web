import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, watch } from 'vue'
import { useDeferredMount } from '~/features/wiki/composables/useDeferredMount'

const frames: FrameRequestCallback[] = []
let painted = 0

async function paint() {
  painted += 1
  for (const callback of frames.splice(0)) callback(painted * 16)
  await flushPromises()
}

async function paintUntil(done: () => boolean) {
  for (let count = 0; count < 10 && !done(); count += 1) await paint()
}

function render() {
  let state!: ReturnType<typeof useDeferredMount>
  const wrapper = mount(
    defineComponent({
      setup() {
        state = useDeferredMount()
        return () => null
      },
    }),
  )
  const log: { ready: boolean; loading: boolean; painted: number }[] = []
  watch([state.ready, state.loading], ([ready, loading]) => log.push({ ready, loading, painted }), {
    flush: 'sync',
  })
  return { ...state, wrapper, log }
}

describe('useDeferredMount', () => {
  beforeEach(() => {
    painted = 0
    frames.length = 0
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) =>
      frames.push(callback),
    )
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('shows loading at once, mounts after the delay and a painted frame, then drops loading a frame later', async () => {
    const { ready, loading, start, log, wrapper } = render()

    void start(true, 240)
    expect(loading.value).toBe(true)
    expect(ready.value).toBe(false)

    await vi.advanceTimersByTimeAsync(239)
    await paint()
    expect(ready.value).toBe(false)

    await vi.advanceTimersByTimeAsync(1)
    const waited = painted
    await paintUntil(() => !loading.value)

    expect(log.map(({ ready, loading }) => ({ ready, loading }))).toEqual([
      { ready: false, loading: true },
      { ready: true, loading: true },
      { ready: true, loading: false },
    ])
    const [, mounted, shown] = log
    expect(mounted!.painted).toBeGreaterThan(waited)
    expect(shown!.painted).toBeGreaterThan(mounted!.painted)
    wrapper.unmount()
  })

  it('mounts after the frames alone when the delay is 0', async () => {
    const { ready, loading, start, wrapper } = render()

    void start(true, 0)
    expect(loading.value).toBe(true)
    expect(ready.value).toBe(false)

    await vi.advanceTimersByTimeAsync(0)
    await paintUntil(() => !loading.value)
    expect(ready.value).toBe(true)
    expect(loading.value).toBe(false)
    wrapper.unmount()
  })

  it('clears both at once and mounts nothing when it is not active', async () => {
    const { ready, loading, start, wrapper } = render()

    void start(true, 0)
    await vi.advanceTimersByTimeAsync(0)
    await paintUntil(() => !loading.value)
    expect(ready.value).toBe(true)

    void start(false, 240)
    expect(ready.value).toBe(false)
    expect(loading.value).toBe(false)
    await vi.advanceTimersByTimeAsync(1000)
    await paintUntil(() => false)
    expect(ready.value).toBe(false)
    wrapper.unmount()
  })

  it('lets a newer start replace the one still waiting', async () => {
    const { ready, loading, start, log, wrapper } = render()

    void start(true, 240)
    void start(false, 0)
    await vi.advanceTimersByTimeAsync(1000)
    await paintUntil(() => false)
    expect(ready.value).toBe(false)
    expect(loading.value).toBe(false)

    void start(true, 240)
    await vi.advanceTimersByTimeAsync(120)
    void start(true, 0)
    await vi.advanceTimersByTimeAsync(0)
    await paintUntil(() => !loading.value)
    expect(ready.value).toBe(true)
    expect(log.filter(entry => entry.ready && entry.loading)).toHaveLength(1)
    wrapper.unmount()
  })

  it('stops when the component unmounts', async () => {
    const { ready, start, wrapper } = render()

    void start(true, 240)
    wrapper.unmount()
    await vi.advanceTimersByTimeAsync(1000)
    await paintUntil(() => false)
    expect(ready.value).toBe(false)
  })
})
