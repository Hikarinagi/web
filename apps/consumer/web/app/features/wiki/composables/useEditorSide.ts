import type { ComputedRef, InjectionKey } from 'vue'
import { pickOf, pickQuery, sideOf, sideQuery, type EditorPick } from '~/features/wiki/editor/route'

export interface EditorSide {
  stack: ComputedRef<number[]>
  top: ComputedRef<number | null>
  pick: ComputedRef<EditorPick | null>
  open: (id: number, focus?: number) => void
  push: (id: number) => void
  swap: (id: number) => void
  back: () => void
  close: () => void
  isOpen: (id: number) => boolean
  choose: (pick: EditorPick) => void
  settle: (ids: number[]) => void
}

export function useEditorSide(): EditorSide {
  const route = useRoute()
  const nav = usePageNav()
  const read = () => ({ stack: sideOf(route.query), pick: pickOf(route.query) })
  const state = shallowRef(read())
  const stack = computed(() => state.value.stack)
  const pick = computed(() => state.value.pick)
  const sync = () => {
    const next = read()
    if (
      sideQuery(next.stack) === sideQuery(stack.value) &&
      pickQuery(next.pick) === pickQuery(pick.value)
    )
      return
    state.value = next
  }
  watch(() => `${route.query.side}|${route.query.pick}`, sync)
  let ticket = 0
  const apply = (next: { stack: number[]; pick: EditorPick | null }, focus?: number) => {
    const navigation = nav.query({
      side: sideQuery(next.stack),
      pick: pickQuery(next.pick),
      focus: focus === undefined ? null : String(focus),
    })
    if (!navigation) return
    const own = ++ticket
    state.value = next
    void Promise.resolve(navigation).finally(() => own === ticket && sync())
  }
  const go = (ids: number[], focus?: number) =>
    apply({ stack: ids.length > 2 ? [ids[0]!, ids.at(-1)!] : ids, pick: null }, focus)
  return {
    stack,
    top: computed(() => stack.value.at(-1) ?? null),
    pick,
    open: (id, focus) => go([id], focus),
    push: id =>
      go(stack.value[0] === undefined || stack.value[0] === id ? [id] : [stack.value[0], id]),
    swap: id => go([...stack.value.slice(0, -1), id]),
    back: () => (pick.value ? go(stack.value) : go(stack.value.slice(0, -1))),
    close: () => go([]),
    isOpen: id => stack.value[0] === id,
    choose: next => apply({ stack: stack.value, pick: next }),
    settle: ids => go(ids),
  }
}

export const EDITOR_SIDE: InjectionKey<EditorSide> = Symbol('wiki-editor-side')
