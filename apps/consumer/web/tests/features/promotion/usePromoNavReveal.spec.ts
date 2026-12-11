import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { usePromoNavReveal } from '../../../app/features/promotion/usePromoNavReveal'

const token = 'a'.repeat(22)
const wrappers: { unmount: () => void }[] = []

function stubWidth(width: number) {
  vi.stubGlobal('matchMedia', (query: string) => {
    const min = /min-width:\s*([\d.]+)/.exec(query)
    const max = /max-width:\s*([\d.]+)/.exec(query)
    const matches = (!min || width >= Number(min[1])) && (!max || width <= Number(max[1]))
    return {
      matches,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }
  })
}

async function reveal(width: number, query: Record<string, string>, preview: string | null) {
  stubWidth(width)
  vi.stubGlobal('useRoute', () => ({ query }))
  vi.stubGlobal('usePromoPreview', () => ref(preview))
  const open = ref(false)
  let inSetup: boolean | undefined
  wrappers.push(
    mount(
      defineComponent({
        setup() {
          usePromoNavReveal(open)
          inSetup = open.value
          return () => h('div')
        },
      }),
    ),
  )
  await nextTick()
  return { inSetup, open: open.value }
}

afterEach(() => {
  wrappers.splice(0).forEach(wrapper => wrapper.unmount())
  vi.unstubAllGlobals()
})

describe('usePromoNavReveal', () => {
  it('opens the menu once mounted on a narrow screen previewing the nav slot', async () => {
    expect((await reveal(390, { promo_slot: 'NAV' }, token)).open).toBe(true)
  })

  it('keeps the menu closed until the header has mounted', async () => {
    expect((await reveal(390, { promo_slot: 'NAV' }, token)).inSetup).toBe(false)
  })

  it('leaves the menu closed on a wide screen', async () => {
    expect((await reveal(1440, { promo_slot: 'NAV' }, token)).open).toBe(false)
  })

  it('leaves the menu closed when another slot is previewed', async () => {
    expect((await reveal(390, { promo_slot: 'GALGAME_DOWNLOADS' }, token)).open).toBe(false)
  })

  it('leaves the menu closed without a preview', async () => {
    expect((await reveal(390, { promo_slot: 'NAV' }, null)).open).toBe(false)
  })
})
