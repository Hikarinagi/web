import { afterEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, reactive } from 'vue'
import type { LocationQuery } from 'vue-router'
import { useEditorSide } from '~/features/wiki/composables/useEditorSide'

type Patch = Record<string, string | null>

const scopes: ReturnType<typeof effectScope>[] = []

async function flush() {
  await nextTick()
  await Promise.resolve()
  await nextTick()
}

function setup(query: LocationQuery = {}) {
  const route = reactive({ query })
  const pending: { patch: Patch; done: () => void }[] = []
  let active = true
  const navigate = vi.fn((patch: Patch) => {
    if (!active) return undefined
    return new Promise<void>(done => pending.push({ patch, done }))
  })
  vi.stubGlobal('useRoute', () => route)
  vi.stubGlobal('usePageNav', () => ({ query: navigate }))
  const scope = effectScope()
  scopes.push(scope)
  const side = scope.run(() => useEditorSide())!

  const land = async () => {
    for (const { patch, done } of pending.splice(0)) {
      route.query = Object.fromEntries(
        Object.entries({ ...route.query, ...patch }).filter(([, value]) => value !== null),
      )
      done()
    }
    await flush()
  }
  const cancel = async (count = pending.length) => {
    for (const { done } of pending.splice(0, count)) done()
    await flush()
  }
  return { side, route, navigate, land, cancel, leave: () => (active = false) }
}

describe('useEditorSide', () => {
  afterEach(() => {
    for (const scope of scopes.splice(0)) scope.stop()
    vi.unstubAllGlobals()
  })

  it('reads the open entries and the pick from the address', () => {
    const { side } = setup({ side: '3~7', pick: 'person.12' })
    expect(side.stack.value).toEqual([3, 7])
    expect(side.top.value).toBe(7)
    expect(side.pick.value).toEqual({ kind: 'person', value: 12 })
    expect(side.isOpen(3)).toBe(true)
    expect(side.isOpen(7)).toBe(false)
  })

  it('opens at most two entries, a pushed one replacing the second', async () => {
    const { side, navigate, land } = setup()

    side.open(1)
    expect(navigate).toHaveBeenLastCalledWith({ side: '1', pick: null, focus: null })
    await land()
    side.push(2)
    expect(side.stack.value).toEqual([1, 2])
    await land()
    side.push(3)
    expect(side.stack.value).toEqual([1, 3])
    expect(navigate).toHaveBeenLastCalledWith({ side: '1~3', pick: null, focus: null })
    await land()
    side.push(1)
    expect(side.stack.value).toEqual([1])
    await land()
    side.settle([4, 5, 6])
    expect(side.stack.value).toEqual([4, 6])
    await land()
    side.swap(8)
    expect(side.stack.value).toEqual([4, 8])
  })

  it('pushes onto an empty column as the first entry', () => {
    const { side } = setup()
    side.push(5)
    expect(side.stack.value).toEqual([5])
  })

  it('goes back, closes and picks by writing the address', async () => {
    const { side, navigate, land } = setup({ side: '1~2' })

    side.back()
    expect(navigate).toHaveBeenLastCalledWith({ side: '1', pick: null, focus: null })
    await land()

    side.choose({ kind: 'character', appearance: 9 })
    expect(navigate).toHaveBeenLastCalledWith({ side: '1', pick: 'character.9', focus: null })
    await land()
    expect(side.pick.value).toEqual({ kind: 'character', appearance: 9 })

    side.back()
    expect(navigate).toHaveBeenLastCalledWith({ side: '1', pick: null, focus: null })
    expect(side.stack.value).toEqual([1])
    expect(side.pick.value).toBeNull()
    await land()

    side.choose({ kind: 'cast' })
    await land()
    side.close()
    expect(navigate).toHaveBeenLastCalledWith({ side: null, pick: null, focus: null })
    expect(side.stack.value).toEqual([])
    expect(side.pick.value).toBeNull()
  })

  it('shows the new state in the same tick as the call, before the address changes', () => {
    const { side, route } = setup({ side: '1' })
    side.push(2)
    expect(route.query.side).toBe('1')
    expect(side.stack.value).toEqual([1, 2])
    expect(side.top.value).toBe(2)
  })

  it('falls back to the address when the navigation is cancelled', async () => {
    const { side, cancel } = setup({ side: '1' })
    side.push(2)
    expect(side.stack.value).toEqual([1, 2])
    await cancel()
    expect(side.stack.value).toEqual([1])
  })

  it('keeps the latest state when an earlier navigation is cancelled after a newer one began', async () => {
    const { side, cancel, land } = setup({ side: '1' })
    side.push(2)
    side.push(3)
    await cancel(1)
    expect(side.stack.value).toEqual([1, 3])
    await land()
    expect(side.stack.value).toEqual([1, 3])
  })

  it('follows the address when it changes from outside', async () => {
    const { side, route } = setup({ side: '1' })
    route.query = { side: '6~7', pick: 'cast' }
    await flush()
    expect(side.stack.value).toEqual([6, 7])
    expect(side.pick.value).toEqual({ kind: 'cast' })
    route.query = {}
    await flush()
    expect(side.stack.value).toEqual([])
    expect(side.pick.value).toBeNull()
  })

  it('changes nothing when the page cannot navigate', () => {
    const { side, leave } = setup({ side: '1' })
    leave()
    side.push(2)
    side.close()
    expect(side.stack.value).toEqual([1])
  })
})
