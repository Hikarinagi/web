import { Code as CodeIcon } from '@lucide/vue'
import CodeExt from '@tiptap/extension-code'
import type { EditorPlugin } from './types'

export const code: EditorPlugin = {
  id: 'code',
  group: 'format-inline',
  order: 3,
  shortcut: 'Mod-e',
  extensions: () => [CodeExt],
  toolbarItem: {
    icon: CodeIcon,
    get tooltip() {
      return translate('hikariEditor.toolbar.code')
    },
    isActive: editor => editor.isActive('code'),
    onClick: editor => {
      editor.chain().focus().toggleCode().run()
    },
  },
}
