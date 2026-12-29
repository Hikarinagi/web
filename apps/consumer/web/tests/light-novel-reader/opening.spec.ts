import type { ReaderRuntimeProgress } from '@ritojs/core'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, ref } from 'vue'
import { useReaderEngine } from '~/features/light-novel-reader/useReaderEngine'
import type { ReaderSettings } from '~/features/light-novel-reader/useReaderSettings'

type Progress = (progress: { loaded: number; total: number }) => void

const engine = vi.hoisted(() => ({
  tell: null as ((progress: ReaderRuntimeProgress) => void) | null,
  settle: null as { resolve: () => void; reject: (error: Error) => void } | null,
}))
const book = vi.hoisted(() => ({ cached: false, tell: null as Progress | null }))
const createStack = vi.hoisted(() => vi.fn())

vi.mock('@ritojs/core', async importOriginal => ({
  ...(await importOriginal<typeof import('@ritojs/core')>()),
  preloadReaderRuntime: (options: { onProgress: (progress: ReaderRuntimeProgress) => void }) => {
    engine.tell = options.onProgress
    return new Promise<void>((resolve, reject) => {
      engine.settle = { resolve, reject }
    })
  },
}))

vi.mock('@ritojs/kit', async importOriginal => ({
  ...(await importOriginal<typeof import('@ritojs/kit')>()),
  canDrawWithWebGl2: () => true,
}))

vi.mock('~/features/light-novel-reader/publication', () => ({
  startSession: async () => ({ publication: { skeleton: { bytes: 100 } } }),
  cachedSkeleton: async () => book.cached || null,
  openPublication: async (_volume: number, _session: unknown, onProgress: Progress) => {
    book.tell = onProgress
    return {}
  },
}))

vi.mock('~/features/light-novel-reader/fonts', () => ({
  fontCatalogue: async () => [{ id: 'original', sha256: 'a', bytes: 0 }],
  cachedFont: async () => true,
  loadFont: async () => new ArrayBuffer(0),
  fontFace: () => ({}),
}))

vi.mock('~/features/light-novel-reader/engine', async importOriginal => ({
  ...(await importOriginal<typeof import('~/features/light-novel-reader/engine')>()),
  createStack,
}))

const mounted: VueWrapper[] = []

beforeEach(() => {
  book.cached = false
  book.tell = null
  engine.tell = null
  createStack.mockResolvedValue({
    controller: { dispose() {} },
    reader: { dispose: async () => {} },
  })
})

afterEach(() => {
  mounted.splice(0).forEach(wrapper => wrapper.unmount())
  createStack.mockReset()
})

function mountEngine() {
  const settings = {
    device: ref({ spread: 'auto', margin: 24, fontSize: 18, lineHeight: 1.8, flow: 'paged' }),
    palette: ref({ background: '#ffffff', text: '#000000' }),
    font: ref('original'),
  } as unknown as ReaderSettings
  let reader!: ReturnType<typeof useReaderEngine>
  mounted.push(
    mount(
      defineComponent({
        setup() {
          reader = useReaderEngine({
            volumeId: () => 1,
            position: () => null,
            host: ref(null),
            size: ref({ width: 800, height: 600 }),
            settings,
            highlights: { adapter: {} as never, prepare: async () => {} },
          })
          return () => null
        },
      }),
    ),
  )
  return reader
}

describe('打开时的下载', () => {
  it('引擎还没下完就开始下载书，进度合在一起算', async () => {
    const reader = mountEngine()
    const opened = reader.open()
    await flushPromises()
    engine.tell!({ loaded: 50, total: 300 })

    expect(book.tell).not.toBeNull()
    expect(reader.phase.value).toBe('download')
    book.tell!({ loaded: 100, total: 100 })
    expect(reader.received.value).toEqual({ loaded: 150, total: 400, reader: true })
    expect(createStack).not.toHaveBeenCalled()

    engine.settle!.resolve()
    await opened
    expect(createStack).toHaveBeenCalledOnce()
  })

  it('书已有缓存时，引擎开始下载才进入下载阶段', async () => {
    book.cached = true
    const reader = mountEngine()
    const opened = reader.open()
    await flushPromises()
    expect(reader.phase.value).toBe('prepare')

    engine.tell!({ loaded: 10, total: 300 })
    expect(reader.phase.value).toBe('download')
    expect(reader.received.value).toEqual({ loaded: 10, total: 300, reader: true })
    engine.settle!.resolve()
    await opened
  })

  it('引擎下载失败时给出网络失败', async () => {
    const reader = mountEngine()
    const opened = reader.open()
    await flushPromises()
    engine.settle!.reject(new Error('The engine did not arrive'))
    await opened
    expect(reader.phase.value).toBe('failed')
    expect(reader.failure.value).toBe('network')
  })
})
