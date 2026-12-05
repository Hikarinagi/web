import {
  Braces,
  Copy,
  Heading2,
  Heading3,
  Heading4,
  List,
  ListOrdered,
  Pilcrow,
  Quote,
  Trash2,
} from '@lucide/vue'
import type { Component } from 'vue'
import type { BlockConversion } from './commands'

export interface BlockConvertItem {
  id: string
  icon: Component
  label: string
  target: BlockConversion
}

export interface BlockActionItem {
  id: string
  icon: Component
  label: string
  danger?: boolean
}

export const BLOCK_CONVERT_ITEMS: BlockConvertItem[] = [
  {
    id: 'paragraph',
    icon: Pilcrow,
    get label() {
      return translate('hikariEditor.block.paragraph')
    },
    target: { kind: 'paragraph' },
  },
  {
    id: 'h2',
    icon: Heading2,
    get label() {
      return translate('hikariEditor.block.h2')
    },
    target: { kind: 'heading', level: 2 },
  },
  {
    id: 'h3',
    icon: Heading3,
    get label() {
      return translate('hikariEditor.block.h3')
    },
    target: { kind: 'heading', level: 3 },
  },
  {
    id: 'h4',
    icon: Heading4,
    get label() {
      return translate('hikariEditor.block.h4')
    },
    target: { kind: 'heading', level: 4 },
  },
  {
    id: 'bullet-list',
    icon: List,
    get label() {
      return translate('hikariEditor.block.bulletList')
    },
    target: { kind: 'bullet_list' },
  },
  {
    id: 'ordered-list',
    icon: ListOrdered,
    get label() {
      return translate('hikariEditor.block.orderedList')
    },
    target: { kind: 'ordered_list' },
  },
  {
    id: 'blockquote',
    icon: Quote,
    get label() {
      return translate('hikariEditor.block.blockquote')
    },
    target: { kind: 'blockquote' },
  },
  {
    id: 'code-block',
    icon: Braces,
    get label() {
      return translate('hikariEditor.block.codeBlock')
    },
    target: { kind: 'code_block' },
  },
]

export const BLOCK_ACTION_ITEMS: BlockActionItem[] = [
  {
    id: 'duplicate',
    icon: Copy,
    get label() {
      return translate('hikariEditor.block.duplicate')
    },
  },
  {
    id: 'delete',
    icon: Trash2,
    get label() {
      return translate('common.delete')
    },
    danger: true,
  },
]
