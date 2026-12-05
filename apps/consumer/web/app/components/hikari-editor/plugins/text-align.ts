import { AlignCenter, AlignJustify, AlignLeft, AlignRight } from '@lucide/vue'
import { TextAlignExtension } from '@hikarinagi/editor-schema'
import type { Editor } from '@tiptap/core'
import type { EditorPlugin } from './types'

const ALIGN_TARGETS = ['paragraph', 'heading'] as const

function setAlign(editor: Editor, value: string | null): void {
  let chain = editor.chain().focus()
  for (const type of ALIGN_TARGETS) chain = chain.updateAttributes(type, { text_align: value })
  chain.run()
}

function hasAlign(editor: Editor, value: string): boolean {
  return ALIGN_TARGETS.some(type => editor.isActive(type, { text_align: value }))
}

export const textAlign: EditorPlugin = {
  id: 'text-align',
  group: 'format-block',
  order: 5,
  extensions: () => [TextAlignExtension],
  toolbarItem: {
    icon: AlignLeft,
    get tooltip() {
      return translate('hikariEditor.align.title')
    },
    variant: 'dropdown',
    isActive: editor =>
      hasAlign(editor, 'center') || hasAlign(editor, 'right') || hasAlign(editor, 'justify'),
    dropdownItems: [
      {
        id: 'left',
        icon: AlignLeft,
        get label() {
          return translate('hikariEditor.align.left')
        },
        onClick: editor => setAlign(editor, null),
      },
      {
        id: 'center',
        icon: AlignCenter,
        get label() {
          return translate('hikariEditor.align.center')
        },
        onClick: editor => setAlign(editor, 'center'),
      },
      {
        id: 'right',
        icon: AlignRight,
        get label() {
          return translate('hikariEditor.align.right')
        },
        onClick: editor => setAlign(editor, 'right'),
      },
      {
        id: 'justify',
        icon: AlignJustify,
        get label() {
          return translate('hikariEditor.align.justify')
        },
        onClick: editor => setAlign(editor, 'justify'),
      },
    ],
  },
}
