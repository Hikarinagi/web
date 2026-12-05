import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  BetweenHorizontalEnd,
  BetweenHorizontalStart,
  BetweenVerticalEnd,
  BetweenVerticalStart,
  Columns3,
  PanelLeft,
  PanelTop,
  Rows3,
  TableCellsMerge,
  TableCellsSplit,
  Trash2,
} from '@lucide/vue'
import type { TableCellAlign } from '@hikarinagi/editor-schema'
import type { EditorMenuItem } from '../menu/Floating.vue'
import type { TableAxis } from './commands'

export const TABLE_ALIGN_ITEMS: {
  id: string
  icon: EditorMenuItem['icon']
  label: string
  value: TableCellAlign | null
}[] = [
  {
    id: 'align-left',
    icon: AlignLeft,
    get label() {
      return translate('hikariEditor.align.left')
    },
    value: null,
  },
  {
    id: 'align-center',
    icon: AlignCenter,
    get label() {
      return translate('hikariEditor.align.center')
    },
    value: 'center',
  },
  {
    id: 'align-right',
    icon: AlignRight,
    get label() {
      return translate('hikariEditor.align.right')
    },
    value: 'right',
  },
]

export function lineItems(axis: TableAxis): EditorMenuItem[] {
  return axis === 'column'
    ? [
        {
          id: 'insert-before',
          icon: BetweenVerticalStart,
          label: translate('hikariEditor.table.insertLeft'),
        },
        {
          id: 'insert-after',
          icon: BetweenVerticalEnd,
          label: translate('hikariEditor.table.insertRight'),
        },
      ]
    : [
        {
          id: 'insert-before',
          icon: BetweenHorizontalStart,
          label: translate('hikariEditor.table.insertAbove'),
        },
        {
          id: 'insert-after',
          icon: BetweenHorizontalEnd,
          label: translate('hikariEditor.table.insertBelow'),
        },
      ]
}

export function headerItem(axis: TableAxis): EditorMenuItem {
  return axis === 'column'
    ? { id: 'header-column', icon: PanelLeft, label: translate('hikariEditor.table.headerColumn') }
    : { id: 'header-row', icon: PanelTop, label: translate('hikariEditor.table.headerRow') }
}

export function cellItems(canMerge: boolean): EditorMenuItem[] {
  return canMerge
    ? [{ id: 'merge', icon: TableCellsMerge, label: translate('hikariEditor.table.merge') }]
    : [{ id: 'split', icon: TableCellsSplit, label: translate('hikariEditor.table.split') }]
}

export function deleteItem(axis: TableAxis): EditorMenuItem {
  return axis === 'column'
    ? {
        id: 'delete',
        icon: Columns3,
        label: translate('hikariEditor.table.deleteColumn'),
        danger: true,
      }
    : { id: 'delete', icon: Rows3, label: translate('hikariEditor.table.deleteRow'), danger: true }
}

export const DELETE_TABLE_ITEM: EditorMenuItem = {
  id: 'delete-table',
  icon: Trash2,
  get label() {
    return translate('hikariEditor.table.delete')
  },
  danger: true,
}
