import type { WikiSearchItem } from '~/features/wiki/entries'

export interface PickOption {
  value: number | 'create' | 'organization'
  label: string
  disabled?: boolean
  note?: string
  item?: WikiSearchItem
}

export interface PickGroup {
  label: string
  options: PickOption[]
}
