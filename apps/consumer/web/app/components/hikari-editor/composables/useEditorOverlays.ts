import { shallowRef, type ShallowRef } from 'vue'

interface ActiveOverlay {
  id: string
  anchor: HTMLElement
  props: Record<string, unknown>
  ownerId?: symbol
}

const active: ShallowRef<ActiveOverlay | null> = shallowRef(null)

export function useEditorOverlays() {
  function openOverlay(
    id: string,
    anchor: HTMLElement,
    props: Record<string, unknown> = {},
    ownerId?: symbol,
  ) {
    active.value = { id, anchor, props, ownerId }
  }
  function closeOverlay(id?: string) {
    if (id && active.value?.id !== id) return
    active.value = null
  }
  return { active, openOverlay, closeOverlay }
}
