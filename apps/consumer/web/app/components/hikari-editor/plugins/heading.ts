import {
  Heading as HeadingIcon,
  Heading2 as Heading2Icon,
  Heading3 as Heading3Icon,
  Heading4 as Heading4Icon,
} from '@lucide/vue'
import HeadingExt from '@tiptap/extension-heading'
import type { EditorPlugin } from './types'

export const heading: EditorPlugin = {
  id: 'heading',
  group: 'format-block',
  order: 0,
  extensions: () => [HeadingExt.configure({ levels: [2, 3, 4] })],
  toolbarItem: {
    icon: HeadingIcon,
    get tooltip() {
      return translate('hikariEditor.toolbar.heading')
    },
    variant: 'dropdown',
    isActive: editor =>
      editor.isActive('heading', { level: 2 }) ||
      editor.isActive('heading', { level: 3 }) ||
      editor.isActive('heading', { level: 4 }),
    dropdownItems: [
      {
        id: 'h2',
        icon: Heading2Icon,
        get label() {
          return translate('hikariEditor.block.h2')
        },
        onClick: editor => {
          editor.chain().focus().toggleHeading({ level: 2 }).run()
        },
      },
      {
        id: 'h3',
        icon: Heading3Icon,
        get label() {
          return translate('hikariEditor.block.h3')
        },
        onClick: editor => {
          editor.chain().focus().toggleHeading({ level: 3 }).run()
        },
      },
      {
        id: 'h4',
        icon: Heading4Icon,
        get label() {
          return translate('hikariEditor.block.h4')
        },
        onClick: editor => {
          editor.chain().focus().toggleHeading({ level: 4 }).run()
        },
      },
    ],
  },
}
