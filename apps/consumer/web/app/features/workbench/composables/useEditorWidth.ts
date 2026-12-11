import type { InjectionKey, Ref } from 'vue'

export const EDITOR_WIDTH: InjectionKey<Readonly<Ref<number>>> = Symbol('workbench-editor-width')

export function useEditorWide(min: number) {
  const width = inject(EDITOR_WIDTH, null)
  return computed(() => !width?.value || width.value >= min)
}
