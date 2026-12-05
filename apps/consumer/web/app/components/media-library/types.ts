export interface MediaValue {
  id: number
  src: string
  width?: number | null
  height?: number | null
  thumb_hash?: string | null
}

export type MediaLibraryMode = 'single' | 'multiple'

export type MediaLibraryStyle = 'dialog' | 'popover'

export interface MediaLibraryOpenOptions {
  mode?: MediaLibraryMode
  max?: number
  style?: MediaLibraryStyle
  anchor?: HTMLElement
}

export interface PendingUpload {
  id: string
  previewUrl: string
}
