import type { ReadingPosition } from '@ritojs/kit'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref, shallowRef } from 'vue'
import type { LightNovelVolumeReaderPageData } from '~~/server/api/pages/light-novel-volumes/[id]/reader.get'
import type { ReaderLocation } from '~/features/light-novel-reader/useReaderLocation'
import { useReaderShelf } from '~/features/light-novel-reader/useReaderShelf'

vi.mock('@hina-ui/vue', () => ({ toast: { success: vi.fn() } }))

beforeEach(() => {
  localStorage.clear()
  vi.stubGlobal(
    'hikariRequest',
    vi.fn(async () => ({
      enabled: true,
      on_progress: false,
      on_status: true,
      statuses: ['GOING'],
    })),
  )
  vi.stubGlobal('useAuthStore', () => ({ user: { id: 9 } }))
  vi.stubGlobal('useState', (_key: string, init: () => unknown) => ref(init()))
})
afterEach(() => vi.unstubAllGlobals())

function open({ signedIn = true, status = 'ONGOING' } = {}) {
  const position = shallowRef<ReadingPosition | null>(null)
  const laid = ref(true)
  let reader!: ReturnType<typeof useReaderShelf>
  mount(
    defineComponent({
      setup() {
        reader = useReaderShelf({
          data: () =>
            ({
              light_novel: { id: 4, publication_status: status },
              reader: signedIn ? { my_rate: null, progress: { on_shelf: false } } : null,
            }) as unknown as LightNovelVolumeReaderPageData,
          location: { position, laid } as unknown as ReaderLocation,
          settle: () => undefined,
        })
        return () => h('div')
      },
    }),
  )
  const at = async (progress: number, textOffset = progress * 1000) => {
    position.value = {
      progress,
      sourceLocator: { href: 'Text/1.xhtml', sourcePoint: { nodePath: [1], textOffset } },
    } as unknown as ReadingPosition
    await flushPromises()
    return reader.join.offer.value
  }
  return { at, laid, reader: () => reader }
}

describe('offering the shelf while reading a novel', () => {
  it('asks once a tenth of the volume is read, and steps aside after a few pages', async () => {
    const { at } = open()
    expect(await at(0.01)).toBe(false)
    expect(await at(0.09)).toBe(false)
    expect(await at(0.1)).toBe(true)
    expect(await at(0.115)).toBe(true)
    expect(await at(0.13)).toBe(false)
    expect(await at(0.4)).toBe(false)
  })

  it('does not greet someone reopening the volume where they left it', async () => {
    const { at } = open()
    expect(await at(0.5)).toBe(false)
    expect(await at(0.51)).toBe(true)
  })

  it('does not take a new layout of the same text for reading on', async () => {
    const { at, laid } = open()
    laid.value = false
    expect(await at(0.26, 50)).toBe(false)
    laid.value = true
    expect(await at(0.108, 50)).toBe(false)
    expect(await at(0.112, 50)).toBe(false)
    expect(await at(0.115, 90)).toBe(true)
  })

  it('leaves guests alone', async () => {
    const { at } = open({ signedIn: false })
    await at(0.01)
    expect(await at(0.3)).toBe(false)
  })

  it('does not speak of new volumes for a series that is complete', () => {
    expect(open().reader().ongoing).toBe(true)
    expect(open({ status: 'COMPLETED' }).reader().ongoing).toBe(false)
  })
})
